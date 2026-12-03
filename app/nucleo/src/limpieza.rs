//! Limpieza de archivos temporales.
//!
//! Regla de seguridad: solo se borran archivos que no se modificaron en las
//! últimas 24 h, porque un programa abierto puede estar usando los más nuevos.
//! Los archivos en uso o sin permiso se saltean y se cuentan como omitidos.

use crate::{Resultado, win};
use serde::Serialize;
use std::{
    fs,
    path::{Path, PathBuf},
    time::{Duration, SystemTime, UNIX_EPOCH},
};

pub const ANTIGUEDAD_MINIMA: Duration = Duration::from_secs(24 * 60 * 60);

/// Cuánto se puede liberar en una carpeta.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Medicion {
    pub bytes: u64,
    pub archivos: u64,
}

/// Lo que pasó al limpiar.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResultadoLimpieza {
    pub bytes_liberados: u64,
    pub archivos_borrados: u64,
    pub archivos_omitidos: u64,
}

impl ResultadoLimpieza {
    pub fn sumar(&mut self, otro: ResultadoLimpieza) {
        self.bytes_liberados += otro.bytes_liberados;
        self.archivos_borrados += otro.archivos_borrados;
        self.archivos_omitidos += otro.archivos_omitidos;
    }
}

/// Un lugar que se puede limpiar, con lo que se liberaría.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Zona {
    pub id: &'static str,
    pub nombre: &'static str,
    pub descripcion: &'static str,
    pub medicion: Medicion,
}

const PAPELERA: &str = "papelera";

/// Carpetas temporales de Windows. Fuera de Windows no hay ninguna: así nunca
/// se borra nada de la PC donde se desarrolla.
fn carpetas_temporales() -> Vec<(&'static str, &'static str, &'static str, PathBuf)> {
    if !cfg!(windows) {
        return Vec::new();
    }
    let windows = std::env::var_os("SystemRoot").map_or_else(|| PathBuf::from(r"C:\Windows"), PathBuf::from);
    vec![
        (
            "temp-usuario",
            "Archivos temporales",
            "Lo que los programas dejan mientras trabajan.",
            std::env::temp_dir(),
        ),
        (
            "temp-windows",
            "Temporales de Windows",
            "Restos de instalaciones y actualizaciones.",
            windows.join("Temp"),
        ),
    ]
}

/// Lugares para limpiar y cuánto se liberaría en cada uno.
pub fn zonas(ahora: SystemTime) -> Vec<Zona> {
    let mut zonas: Vec<Zona> = carpetas_temporales()
        .into_iter()
        .map(|(id, nombre, descripcion, dir)| Zona {
            id,
            nombre,
            descripcion,
            medicion: medir_carpeta(&dir, ANTIGUEDAD_MINIMA, ahora),
        })
        .collect();
    if let Some(medicion) = win::medir_papelera() {
        zonas.push(Zona {
            id: PAPELERA,
            nombre: "Papelera de reciclaje",
            descripcion: "Archivos que ya borraste.",
            medicion,
        });
    }
    zonas
}

/// Limpia las zonas elegidas. Los ids desconocidos se ignoran.
pub fn limpiar(ids: &[String], ahora: SystemTime) -> Resultado<ResultadoLimpieza> {
    let mut total = ResultadoLimpieza::default();
    for (id, _, _, dir) in carpetas_temporales() {
        if ids.iter().any(|i| i == id) {
            total.sumar(limpiar_carpeta(&dir, ANTIGUEDAD_MINIMA, ahora));
        }
    }
    if ids.iter().any(|i| i == PAPELERA) {
        let m = win::vaciar_papelera()?;
        total.sumar(ResultadoLimpieza {
            bytes_liberados: m.bytes,
            archivos_borrados: m.archivos,
            archivos_omitidos: 0,
        });
    }
    Ok(total)
}

/// Mide los archivos de `carpeta` que se borrarían con [`limpiar_carpeta`].
pub fn medir_carpeta(carpeta: &Path, antiguedad: Duration, ahora: SystemTime) -> Medicion {
    let c = Contenido::de(carpeta, antiguedad, ahora);
    Medicion { bytes: c.viejos.iter().map(|(_, b)| b).sum(), archivos: c.viejos.len() as u64 }
}

/// Borra los archivos viejos de `carpeta` (sin entrar en accesos directos ni
/// enlaces) y después las subcarpetas que quedaron vacías. La carpeta raíz no
/// se borra nunca.
pub fn limpiar_carpeta(carpeta: &Path, antiguedad: Duration, ahora: SystemTime) -> ResultadoLimpieza {
    Contenido::de(carpeta, antiguedad, ahora).borrar()
}

/// ¿La carpeta que contiene `ruta`, con enlaces y junctions resueltos, sigue
/// dentro de `raiz` (ya resuelta)? Se mira la carpeta y no el archivo: si el
/// archivo mismo es un enlace, `remove_file` borra el enlace, no el destino.
fn sigue_adentro(raiz: &Path, ruta: &Path) -> bool {
    ruta.parent().and_then(|p| fs::canonicalize(p).ok()).is_some_and(|p| p.starts_with(raiz))
}

/// Lo que hay para limpiar dentro de una carpeta. Es el único recorrido del
/// disco, así medir y limpiar no pueden decidir cosas distintas.
#[derive(Default)]
struct Contenido {
    raiz: PathBuf,
    viejos: Vec<(PathBuf, u64)>,
    subcarpetas: Vec<PathBuf>,
}

impl Contenido {
    fn de(carpeta: &Path, antiguedad: Duration, ahora: SystemTime) -> Self {
        let limite = ahora.checked_sub(antiguedad).unwrap_or(UNIX_EPOCH);
        let mut c = Contenido { raiz: carpeta.to_path_buf(), ..Contenido::default() };
        c.explorar(carpeta, limite);
        c
    }

    /// Antes de borrar cada cosa vuelve a mirar dónde está de verdad: si otro
    /// programa cambió una carpeta por un enlace después de medir, lo saltea.
    fn borrar(self) -> ResultadoLimpieza {
        let Ok(raiz) = fs::canonicalize(&self.raiz) else {
            return ResultadoLimpieza { archivos_omitidos: self.viejos.len() as u64, ..Default::default() };
        };
        let adentro = |ruta: &Path| sigue_adentro(&raiz, ruta);
        let mut r = ResultadoLimpieza::default();
        for (ruta, bytes) in self.viejos {
            if !adentro(&ruta) {
                r.archivos_omitidos += 1;
                continue;
            }
            match fs::remove_file(&ruta) {
                Ok(()) => {
                    r.bytes_liberados += bytes;
                    r.archivos_borrados += 1;
                }
                Err(_) => r.archivos_omitidos += 1,
            }
        }
        // Las subcarpetas vienen de la más profunda a la menos profunda, así que
        // una carpeta que se vacía al borrar sus hijas también se borra.
        // `remove_dir` solo borra carpetas vacías: si queda algo adentro, falla y se deja.
        for sub in self.subcarpetas.into_iter().filter(|s| adentro(s)) {
            let _ = fs::remove_dir(sub);
        }
        r
    }

    fn explorar(&mut self, carpeta: &Path, limite: SystemTime) {
        let Ok(entradas) = fs::read_dir(carpeta) else { return };
        for entrada in entradas.flatten() {
            // `DirEntry::metadata` no sigue enlaces: un enlace no es ni carpeta
            // ni archivo, así que nunca se sale de la carpeta que se limpia.
            let Ok(meta) = entrada.metadata() else { continue };
            let ruta = entrada.path();
            if meta.is_dir() {
                self.explorar(&ruta, limite);
                self.subcarpetas.push(ruta);
            } else if meta.is_file() && meta.modified().is_ok_and(|m| m <= limite) {
                self.viejos.push((ruta, meta.len()));
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs::File;

    const HORA: Duration = Duration::from_secs(3600);

    fn archivo(dir: &Path, nombre: &str, bytes: usize, edad: Duration) {
        let ruta = dir.join(nombre);
        fs::create_dir_all(ruta.parent().unwrap()).unwrap();
        fs::write(&ruta, vec![0u8; bytes]).unwrap();
        File::options().write(true).open(&ruta).unwrap().set_modified(SystemTime::now() - edad).unwrap();
    }

    #[test]
    fn mide_solo_los_archivos_viejos() {
        let tmp = tempfile::tempdir().unwrap();
        archivo(tmp.path(), "viejo.tmp", 100, 48 * HORA);
        archivo(tmp.path(), "sub/viejo2.tmp", 50, 30 * HORA);
        archivo(tmp.path(), "nuevo.tmp", 999, HORA);

        let m = medir_carpeta(tmp.path(), ANTIGUEDAD_MINIMA, SystemTime::now());

        assert_eq!(m, Medicion { bytes: 150, archivos: 2 });
    }

    #[test]
    fn limpiar_borra_los_viejos_deja_los_nuevos_y_las_carpetas_vacias_desaparecen() {
        let tmp = tempfile::tempdir().unwrap();
        archivo(tmp.path(), "viejo.tmp", 100, 48 * HORA);
        archivo(tmp.path(), "sub/viejo2.tmp", 50, 30 * HORA);
        archivo(tmp.path(), "nuevo.tmp", 999, HORA);

        let r = limpiar_carpeta(tmp.path(), ANTIGUEDAD_MINIMA, SystemTime::now());

        assert_eq!(r, ResultadoLimpieza { bytes_liberados: 150, archivos_borrados: 2, archivos_omitidos: 0 });
        assert!(tmp.path().join("nuevo.tmp").exists());
        assert!(!tmp.path().join("viejo.tmp").exists());
        assert!(!tmp.path().join("sub").exists());
        assert!(tmp.path().exists(), "la carpeta raíz no se borra");
    }

    #[test]
    fn limpiar_dos_veces_deja_lo_mismo() {
        let tmp = tempfile::tempdir().unwrap();
        archivo(tmp.path(), "viejo.tmp", 100, 48 * HORA);
        limpiar_carpeta(tmp.path(), ANTIGUEDAD_MINIMA, SystemTime::now());

        let segunda = limpiar_carpeta(tmp.path(), ANTIGUEDAD_MINIMA, SystemTime::now());

        assert_eq!(segunda, ResultadoLimpieza::default());
    }

    #[test]
    fn una_carpeta_que_no_existe_mide_cero() {
        let m = medir_carpeta(Path::new("/no/existe/seguro"), ANTIGUEDAD_MINIMA, SystemTime::now());
        assert_eq!(m, Medicion::default());
    }

    #[cfg(windows)]
    #[test]
    fn en_windows_encuentra_las_carpetas_temporales() {
        let ids: Vec<_> = zonas(SystemTime::now()).iter().map(|z| z.id).collect();
        assert!(ids.contains(&"temp-usuario") && ids.contains(&"temp-windows"), "{ids:?}");
    }

    #[cfg(not(windows))]
    #[test]
    fn fuera_de_windows_no_hay_nada_para_limpiar() {
        assert!(zonas(SystemTime::now()).is_empty());
    }

    #[cfg(unix)]
    #[test]
    fn no_sigue_enlaces_hacia_afuera() {
        let afuera = tempfile::tempdir().unwrap();
        archivo(afuera.path(), "importante.doc", 10, 48 * HORA);
        let tmp = tempfile::tempdir().unwrap();
        std::os::unix::fs::symlink(afuera.path(), tmp.path().join("enlace")).unwrap();

        limpiar_carpeta(tmp.path(), ANTIGUEDAD_MINIMA, SystemTime::now());

        assert!(afuera.path().join("importante.doc").exists());
    }

    /// Ataque conocido en limpiadores: otro programa cambia una subcarpeta por
    /// un enlace (en Windows, una junction) entre que se mide y se borra. Con la
    /// app en modo administrador, borraría un archivo de otro lugar.
    #[cfg(unix)]
    #[test]
    fn si_cambian_una_carpeta_por_un_enlace_despues_de_medir_no_borra_afuera() {
        let afuera = tempfile::tempdir().unwrap();
        archivo(afuera.path(), "importante.doc", 10, 48 * HORA);
        let tmp = tempfile::tempdir().unwrap();
        archivo(tmp.path(), "sub/importante.doc", 10, 48 * HORA);
        let medido = Contenido::de(tmp.path(), ANTIGUEDAD_MINIMA, SystemTime::now());
        fs::remove_dir_all(tmp.path().join("sub")).unwrap();
        std::os::unix::fs::symlink(afuera.path(), tmp.path().join("sub")).unwrap();

        let r = medido.borrar();

        assert!(afuera.path().join("importante.doc").exists());
        assert_eq!(r, ResultadoLimpieza { bytes_liberados: 0, archivos_borrados: 0, archivos_omitidos: 1 });
    }
}
