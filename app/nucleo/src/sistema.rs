//! Borde con el sistema operativo: lee CPU, RAM, disco y procesos con
//! `sysinfo` y los convierte a los tipos del dominio. La lógica vive en
//! `procesos` y en funciones puras de este módulo.

use crate::{
    Error, Resultado,
    procesos::{self, App, Proceso},
    win,
};
use serde::Serialize;
use std::{
    collections::HashMap,
    path::{Path, PathBuf},
};
use sysinfo::{Disks, Pid, ProcessesToUpdate, System};

/// Foto del uso de la PC.
#[derive(Debug, Clone, Copy, Default, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EstadoSistema {
    /// Porcentaje de CPU usado (0 a 100).
    pub cpu: f32,
    pub ram_usada: u64,
    pub ram_total: u64,
    pub disco_usado: u64,
    pub disco_total: u64,
}

/// Cómo se cerró una app.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Cierre {
    /// Se le pidió a la app que se cierre, como al tocar la X. Si tiene algo
    /// sin guardar, ella misma le pregunta a la persona.
    Amable,
    /// Se terminó a la fuerza (no tenía ventanas o la persona lo pidió).
    Forzado,
}

/// Un disco visto desde el dominio.
#[derive(Debug, Clone, Copy)]
pub struct Disco<'a> {
    pub montaje: &'a Path,
    pub total: u64,
    pub libre: u64,
}

/// Devuelve `(usado, total)` del disco donde está el sistema (`C:\` o `/`).
/// Si no aparece, el disco más grande.
pub fn disco_principal(discos: &[Disco]) -> Option<(u64, u64)> {
    let raiz = Path::new(if cfg!(windows) { "C:\\" } else { "/" });
    let d = discos.iter().find(|d| d.montaje == raiz).or_else(|| discos.iter().max_by_key(|d| d.total))?;
    Some((d.total.saturating_sub(d.libre), d.total))
}

pub struct Sistema {
    sys: System,
    discos: Option<Disks>,
    descripciones: HashMap<PathBuf, Option<String>>,
}

impl Sistema {
    pub fn nuevo() -> Resultado<Self> {
        let mut sys = System::new().map_err(|e| Error::Sistema(e.to_string()))?;
        // La CPU se mide comparando dos lecturas: esta es la primera.
        sys.refresh_cpu_usage();
        Ok(Sistema { sys, discos: Disks::new_with_refreshed_list().ok(), descripciones: HashMap::new() })
    }

    pub fn estado(&mut self) -> EstadoSistema {
        self.sys.refresh_cpu_usage();
        self.sys.refresh_memory();
        let (disco_usado, disco_total) = self.leer_disco().unwrap_or_default();
        EstadoSistema {
            cpu: self.sys.global_cpu_usage(),
            ram_usada: self.sys.used_memory(),
            ram_total: self.sys.total_memory(),
            disco_usado,
            disco_total,
        }
    }

    fn leer_disco(&mut self) -> Option<(u64, u64)> {
        let discos = self.discos.as_mut()?;
        discos.refresh(true);
        let vista: Vec<Disco> = discos
            .iter()
            .map(|d| Disco { montaje: d.mount_point(), total: d.total_space(), libre: d.available_space() })
            .collect();
        disco_principal(&vista)
    }

    /// Apps abiertas, agrupadas, de mayor a menor consumo de RAM.
    pub fn apps(&mut self) -> Vec<App> {
        self.sys.refresh_processes(ProcessesToUpdate::All, true);
        let nucleos = self.sys.cpus().len().max(1) as f32;
        let propio = std::process::id();
        let leidos: Vec<Proceso> = self
            .sys
            .processes()
            .values()
            // En Linux los hilos aparecen como procesos: se descartan.
            .filter(|p| p.thread_kind().is_none())
            .map(|p| Proceso {
                pid: p.pid().as_u32(),
                padre: p.parent().map(Pid::as_u32),
                exe: p.name().to_string_lossy().into_owned(),
                ruta: p.exe().map(Path::to_path_buf),
                cpu: p.cpu_usage() / nucleos,
                ram: p.memory(),
            })
            .collect();
        let cache = &mut self.descripciones;
        procesos::agrupar(leidos, propio, |ruta| {
            cache.entry(ruta.to_path_buf()).or_insert_with(|| win::descripcion_del_exe(ruta)).clone()
        })
    }

    /// Cierra una app. Sin `forzar`, primero le pide amablemente que se cierre
    /// (como tocar la X); solo si no tiene ventanas la termina a la fuerza.
    pub fn cerrar_app(&mut self, id: &str, forzar: bool) -> Resultado<Cierre> {
        let app = self
            .apps()
            .into_iter()
            .find(|a| a.id == id)
            .ok_or_else(|| Error::NoEncontrado(id.to_string()))?;
        procesos::verificar_que_se_puede_cerrar(&app)?;
        if !forzar && win::pedir_cierre(&app.pids) {
            return Ok(Cierre::Amable);
        }
        for pid in &app.pids {
            if let Some(p) = self.sys.process(Pid::from_u32(*pid)) {
                p.kill();
            }
        }
        Ok(Cierre::Forzado)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn disco(montaje: &str, total: u64, libre: u64) -> Disco<'_> {
        Disco { montaje: Path::new(montaje), total, libre }
    }

    #[test]
    fn elige_el_disco_del_sistema() {
        let raiz = if cfg!(windows) { "C:\\" } else { "/" };
        let discos = [disco("/media/usb", 900, 100), disco(raiz, 500, 200)];
        assert_eq!(disco_principal(&discos), Some((300, 500)));
    }

    #[test]
    fn si_no_esta_el_del_sistema_usa_el_mas_grande() {
        let discos = [disco("/a", 100, 50), disco("/b", 800, 100)];
        assert_eq!(disco_principal(&discos), Some((700, 800)));
    }

    #[test]
    fn sin_discos_no_hay_dato() {
        assert_eq!(disco_principal(&[]), None);
    }

    #[test]
    fn un_proceso_abierto_por_la_propia_app_no_aparece_en_la_lista() {
        let (programa, args): (&str, &[&str]) =
            if cfg!(windows) { ("ping", &["-n", "20", "127.0.0.1"]) } else { ("sleep", &["20"]) };
        let mut hijo = std::process::Command::new(programa).args(args).spawn().unwrap();
        let pid = hijo.id();

        let apps = Sistema::nuevo().unwrap().apps();
        let _ = hijo.kill();
        let _ = hijo.wait();

        assert!(apps.iter().all(|a| !a.pids.contains(&pid)), "el proceso {pid} es de la propia app");
    }

    #[test]
    fn lee_la_pc_real_sin_fallar() {
        let mut s = Sistema::nuevo().unwrap();
        let e = s.estado();
        assert!(e.ram_total > 0 && e.ram_usada <= e.ram_total);
        assert!(!s.apps().is_empty());
    }
}
