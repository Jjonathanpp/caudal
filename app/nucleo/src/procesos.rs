//! Apps abiertas, agrupadas y con nombre entendible.

use crate::{
    Error, Resultado,
    catalogo::{self, Semaforo},
};
use serde::Serialize;
use std::{
    collections::HashMap,
    path::{Path, PathBuf},
};

/// Un proceso tal como lo leímos del sistema (dato ya validado en el borde).
#[derive(Debug, Clone, PartialEq)]
pub struct Proceso {
    pub pid: u32,
    /// Nombre del ejecutable, por ejemplo `chrome.exe`.
    pub exe: String,
    pub ruta: Option<PathBuf>,
    /// Porcentaje de **toda** la CPU (0 a 100), no de un núcleo.
    pub cpu: f32,
    /// Bytes de RAM.
    pub ram: u64,
}

/// Una app para mostrar: todos los procesos del mismo ejecutable juntos.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct App {
    /// El ejecutable en minúsculas: identifica la app al cerrarla.
    pub id: String,
    pub nombre: String,
    pub exe: String,
    pub ruta: Option<String>,
    pub categoria: String,
    pub explicacion: String,
    pub semaforo: Semaforo,
    pub procesos: u32,
    pub cpu: f32,
    pub ram: u64,
    #[serde(skip)]
    pub pids: Vec<u32>,
}

/// Agrupa los procesos por ejecutable y los ordena de mayor a menor consumo de RAM.
///
/// `descripcion` devuelve la descripción guardada en el `.exe` (lo que muestra
/// el Administrador de tareas); se usa cuando el programa no está en el catálogo.
pub fn agrupar(
    procesos: impl IntoIterator<Item = Proceso>,
    mut descripcion: impl FnMut(&Path) -> Option<String>,
) -> Vec<App> {
    let mut por_exe: HashMap<String, App> = HashMap::new();
    for p in procesos {
        let app =
            por_exe.entry(p.exe.to_lowercase()).or_insert_with_key(|id| nueva_app(id, &p, &mut descripcion));
        app.procesos += 1;
        app.cpu += p.cpu;
        app.ram += p.ram;
        app.pids.push(p.pid);
    }
    let mut apps: Vec<App> = por_exe.into_values().collect();
    apps.sort_by(|a, b| b.ram.cmp(&a.ram).then_with(|| a.nombre.cmp(&b.nombre)));
    apps
}

fn nueva_app(id: &str, p: &Proceso, descripcion: &mut impl FnMut(&Path) -> Option<String>) -> App {
    let c = catalogo::clasificar(&p.exe, p.ruta.as_deref());
    let nombre = c
        .nombre
        .or_else(|| p.ruta.as_deref().and_then(&mut *descripcion))
        .unwrap_or_else(|| sin_extension(&p.exe).to_string());
    App {
        id: id.to_string(),
        nombre,
        exe: p.exe.clone(),
        ruta: p.ruta.as_ref().map(|r| r.display().to_string()),
        categoria: c.categoria,
        explicacion: c.explicacion,
        semaforo: c.semaforo,
        procesos: 0,
        cpu: 0.0,
        ram: 0,
        pids: Vec::new(),
    }
}

fn sin_extension(exe: &str) -> &str {
    exe.strip_suffix(".exe").or_else(|| exe.strip_suffix(".EXE")).unwrap_or(exe)
}

/// Verifica que una app se pueda cerrar desde la app.
pub fn verificar_que_se_puede_cerrar(app: &App) -> Resultado<()> {
    match app.semaforo {
        Semaforo::Rojo => Err(Error::Protegido(app.nombre.clone())),
        Semaforo::Verde | Semaforo::Amarillo => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn proceso(pid: u32, exe: &str, cpu: f32, ram: u64) -> Proceso {
        Proceso { pid, exe: exe.into(), ruta: Some(PathBuf::from(format!("/apps/{exe}"))), cpu, ram }
    }

    fn sin_descripcion(_: &Path) -> Option<String> {
        None
    }

    #[test]
    fn junta_los_procesos_de_la_misma_app_y_suma_su_consumo() {
        let apps = agrupar(
            [
                proceso(1, "chrome.exe", 1.5, 100),
                proceso(2, "chrome.exe", 2.0, 300),
                proceso(3, "Chrome.exe", 0.5, 100),
            ],
            sin_descripcion,
        );

        assert_eq!(apps.len(), 1);
        let chrome = &apps[0];
        assert_eq!(chrome.nombre, "Google Chrome");
        assert_eq!(chrome.procesos, 3);
        assert_eq!(chrome.ram, 500);
        assert!((chrome.cpu - 4.0).abs() < f32::EPSILON);
        assert_eq!(chrome.semaforo, Semaforo::Verde);
        let mut pids = chrome.pids.clone();
        pids.sort();
        assert_eq!(pids, [1, 2, 3]);
    }

    #[test]
    fn ordena_de_mayor_a_menor_ram() {
        let apps = agrupar(
            [
                proceso(1, "Spotify.exe", 0.0, 200),
                proceso(2, "Discord.exe", 0.0, 900),
                proceso(3, "vlc.exe", 0.0, 50),
            ],
            sin_descripcion,
        );
        let nombres: Vec<_> = apps.iter().map(|a| a.nombre.as_str()).collect();
        assert_eq!(nombres, ["Discord", "Spotify", "VLC"]);
    }

    #[test]
    fn un_programa_desconocido_usa_la_descripcion_del_exe() {
        let apps = agrupar([proceso(1, "xyz.exe", 0.0, 10)], |_| Some("Editor de fotos XYZ".into()));
        assert_eq!(apps[0].nombre, "Editor de fotos XYZ");
        assert_eq!(apps[0].semaforo, Semaforo::Amarillo);
    }

    #[test]
    fn sin_descripcion_usa_el_nombre_del_archivo_sin_extension() {
        let apps = agrupar([proceso(1, "mi-app.exe", 0.0, 10)], sin_descripcion);
        assert_eq!(apps[0].nombre, "mi-app");
        assert_eq!(apps[0].id, "mi-app.exe");
    }

    #[test]
    fn no_deja_cerrar_una_app_roja() {
        let apps = agrupar([proceso(1, "svchost.exe", 0.0, 10)], sin_descripcion);
        assert!(matches!(verificar_que_se_puede_cerrar(&apps[0]), Err(Error::Protegido(_))));
    }

    #[test]
    fn deja_cerrar_una_app_verde() {
        let apps = agrupar([proceso(1, "Spotify.exe", 0.0, 10)], sin_descripcion);
        assert!(verificar_que_se_puede_cerrar(&apps[0]).is_ok());
    }
}
