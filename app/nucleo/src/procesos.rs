//! Apps abiertas, agrupadas y con nombre entendible.

use crate::{
    Error, Resultado,
    catalogo::{self, Semaforo},
    paquetes,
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
    /// Proceso que lo abrió, si Windows lo informa.
    pub padre: Option<u32>,
    /// Nombre del ejecutable, por ejemplo `chrome.exe`.
    pub exe: String,
    pub ruta: Option<PathBuf>,
    /// Porcentaje de **toda** la CPU (0 a 100), no de un núcleo.
    pub cpu: f32,
    /// Bytes de RAM.
    pub ram: u64,
}

/// Una app para mostrar: el programa y sus procesos ayudantes, juntos.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct App {
    /// El ejecutable del programa, en minúsculas: identifica la app al cerrarla.
    pub id: String,
    pub nombre: String,
    pub exe: String,
    pub ruta: Option<String>,
    pub categoria: String,
    pub explicacion: String,
    /// Qué dejaría de andar si se cerrara (solo procesos protegidos).
    pub si_se_cierra: Option<String>,
    pub semaforo: Semaforo,
    pub procesos: u32,
    pub cpu: f32,
    pub ram: u64,
    pub identidad: String,
    #[serde(skip)]
    pub pids: Vec<u32>,
}

/// Agrupa los procesos en apps y las ordena de mayor a menor consumo de RAM.
///
/// `propio` es el PID de esta app: ni ella ni sus procesos aparecen nunca.
/// `descripcion` devuelve la descripción guardada en el `.exe` (lo que muestra
/// el Administrador de tareas); se usa cuando el programa no está en el catálogo.
pub fn agrupar(
    procesos: impl IntoIterator<Item = Proceso>,
    propio: u32,
    mut descripcion: impl FnMut(&Path) -> Option<String>,
) -> Vec<App> {
    let arbol = Arbol { procesos: procesos.into_iter().map(|p| (p.pid, p)).collect() };
    let mut por_app: HashMap<String, App> = HashMap::new();
    for p in arbol.procesos.values().filter(|p| !arbol.desciende_de(p, propio)) {
        let anfitrion = arbol.anfitrion(p);
        let app = por_app
            .entry(anfitrion.exe.to_lowercase())
            .or_insert_with_key(|id| nueva_app(id, anfitrion, &mut descripcion));
        app.procesos += 1;
        app.cpu += p.cpu;
        app.ram += p.ram;
        app.pids.push(p.pid);
    }
    let mut apps: Vec<App> = por_app.into_values().collect();
    apps.sort_by(|a, b| b.ram.cmp(&a.ram).then_with(|| a.nombre.cmp(&b.nombre)));
    apps
}

/// Hasta dónde se sube buscando padres. Corta ciclos y PIDs reutilizados.
const PROFUNDIDAD_MAXIMA: usize = 32;

/// Los procesos por PID, para seguir quién abrió a quién.
struct Arbol {
    procesos: HashMap<u32, Proceso>,
}

impl Arbol {
    /// El proceso, su padre, el padre del padre…
    fn ancestros<'a>(&'a self, p: &'a Proceso) -> impl Iterator<Item = &'a Proceso> {
        std::iter::successors(Some(p), |q| q.padre.and_then(|pid| self.procesos.get(&pid)))
            .take(PROFUNDIDAD_MAXIMA)
    }

    fn desciende_de(&self, p: &Proceso, pid: u32) -> bool {
        self.ancestros(p).any(|q| q.pid == pid)
    }

    /// La app a la que pertenece: el primero de la cadena que no es un
    /// componente compartido. Si no hay ninguno, el propio proceso.
    fn anfitrion<'a>(&'a self, p: &'a Proceso) -> &'a Proceso {
        self.ancestros(p).find(|q| !catalogo::es_compartido(&q.exe)).unwrap_or(p)
    }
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
        si_se_cierra: c.si_se_cierra,
        semaforo: c.semaforo,
        procesos: 0,
        cpu: 0.0,
        ram: 0,
        identidad: paquetes::identidad(&p.exe, p.ruta.as_deref().and_then(Path::to_str)),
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

    /// Ningún proceso de los tests es la propia app.
    const NINGUNO: u32 = u32::MAX;

    fn proceso(pid: u32, exe: &str, cpu: f32, ram: u64) -> Proceso {
        Proceso {
            pid,
            padre: None,
            exe: exe.into(),
            ruta: Some(PathBuf::from(format!("/apps/{exe}"))),
            cpu,
            ram,
        }
    }

    fn hijo(pid: u32, exe: &str, padre: u32, ram: u64) -> Proceso {
        Proceso { padre: Some(padre), ..proceso(pid, exe, 0.0, ram) }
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
            NINGUNO,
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
            NINGUNO,
            sin_descripcion,
        );
        let nombres: Vec<_> = apps.iter().map(|a| a.nombre.as_str()).collect();
        assert_eq!(nombres, ["Discord", "Spotify", "VLC"]);
    }

    #[test]
    fn un_programa_desconocido_usa_la_descripcion_del_exe() {
        let apps = agrupar([proceso(1, "xyz.exe", 0.0, 10)], NINGUNO, |_| Some("Editor de fotos XYZ".into()));
        assert_eq!(apps[0].nombre, "Editor de fotos XYZ");
        assert_eq!(apps[0].semaforo, Semaforo::Amarillo);
    }

    #[test]
    fn sin_descripcion_usa_el_nombre_del_archivo_sin_extension() {
        let apps = agrupar([proceso(1, "mi-app.exe", 0.0, 10)], NINGUNO, sin_descripcion);
        assert_eq!(apps[0].nombre, "mi-app");
        assert_eq!(apps[0].id, "mi-app.exe");
    }

    #[test]
    fn no_deja_cerrar_una_app_roja() {
        let apps = agrupar([proceso(1, "svchost.exe", 0.0, 10)], NINGUNO, sin_descripcion);
        assert!(matches!(verificar_que_se_puede_cerrar(&apps[0]), Err(Error::Protegido(_))));
    }

    #[test]
    fn deja_cerrar_una_app_verde() {
        let apps = agrupar([proceso(1, "Spotify.exe", 0.0, 10)], NINGUNO, sin_descripcion);
        assert!(verificar_que_se_puede_cerrar(&apps[0]).is_ok());
    }

    #[test]
    fn los_procesos_web_de_una_app_se_suman_a_esa_app() {
        let apps = agrupar(
            [
                proceso(10, "ms-teams.exe", 0.0, 300),
                hijo(11, "msedgewebview2.exe", 10, 200),
                hijo(12, "msedgewebview2.exe", 11, 100),
            ],
            NINGUNO,
            sin_descripcion,
        );

        assert_eq!(apps.len(), 1);
        assert_eq!(apps[0].nombre, "Microsoft Teams");
        assert_eq!(apps[0].ram, 600);
        let mut pids = apps[0].pids.clone();
        pids.sort();
        assert_eq!(pids, [10, 11, 12]);
    }

    #[test]
    fn la_propia_app_y_sus_procesos_no_aparecen_nunca() {
        let apps = agrupar(
            [
                proceso(100, "caudal.exe", 0.0, 50),
                hijo(101, "msedgewebview2.exe", 100, 80),
                hijo(102, "msedgewebview2.exe", 101, 40),
                proceso(5, "chrome.exe", 0.0, 10),
            ],
            100,
            sin_descripcion,
        );

        let ids: Vec<_> = apps.iter().map(|a| a.id.as_str()).collect();
        assert_eq!(ids, ["chrome.exe"]);
    }

    #[test]
    fn un_componente_web_sin_app_conocida_queda_aparte_y_no_se_puede_cerrar() {
        let apps = agrupar([hijo(7, "msedgewebview2.exe", 999, 10)], NINGUNO, sin_descripcion);

        assert_eq!(apps.len(), 1);
        assert_eq!(apps[0].semaforo, Semaforo::Rojo);
        assert!(verificar_que_se_puede_cerrar(&apps[0]).is_err());
    }

    #[test]
    fn no_se_cuelga_si_los_padres_forman_un_ciclo() {
        let apps = agrupar(
            [hijo(1, "msedgewebview2.exe", 2, 10), hijo(2, "msedgewebview2.exe", 1, 10)],
            NINGUNO,
            sin_descripcion,
        );
        assert_eq!(apps.len(), 1);
    }

    #[test]
    fn una_app_de_la_store_se_identifica_por_la_familia_de_su_paquete() {
        let telefono = Proceso {
            ruta: Some(PathBuf::from(
                r"C:\Program Files\WindowsApps\Microsoft.YourPhone_1.24092.123.0_x64__8wekyb3d8bbwe\PhoneExperienceHost.exe",
            )),
            ..proceso(7, "PhoneExperienceHost.exe", 0.0, 10)
        };
        let apps = agrupar([telefono, proceso(8, "Discord.exe", 0.0, 5)], NINGUNO, sin_descripcion);
        let identidades: Vec<_> = apps.iter().map(|a| a.identidad.as_str()).collect();
        assert_eq!(identidades, ["microsoft.yourphone_8wekyb3d8bbwe", "discord.exe"]);
    }
}
