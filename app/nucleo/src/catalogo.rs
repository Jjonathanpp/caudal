//! Catálogo de procesos conocidos: traduce `OneDrive.exe` a «OneDrive, sincroniza
//! tus archivos con la nube» y decide el semáforo (qué se puede tocar y qué no).

use serde::{Deserialize, Serialize};
use std::{collections::HashMap, path::Path, sync::LazyLock};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Semaforo {
    /// Se puede cerrar o desactivar sin problema.
    Verde,
    /// Depende de si la persona lo usa.
    Amarillo,
    /// Parte de Windows: la app nunca deja cerrarlo ni desactivarlo.
    Rojo,
}

#[derive(Debug, Clone, Deserialize)]
struct Entrada {
    exe: String,
    nombre: String,
    categoria: String,
    explicacion: String,
    semaforo: Semaforo,
    /// Componente que otras apps abren como ayudante (por ejemplo WebView2):
    /// su consumo se suma a la app que lo abrió.
    #[serde(default)]
    compartido: bool,
}

static CATALOGO: LazyLock<HashMap<String, Entrada>> = LazyLock::new(|| {
    let lista: Vec<Entrada> =
        serde_json::from_str(include_str!("catalogo.json")).expect("catalogo.json inválido");
    lista.into_iter().map(|e| (e.exe.to_lowercase(), e)).collect()
});

/// ¿Es un componente que trabaja para otra app, como `msedgewebview2.exe`?
pub fn es_compartido(exe: &str) -> bool {
    CATALOGO.get(&exe.to_lowercase()).is_some_and(|e| e.compartido)
}

/// Resultado de clasificar un ejecutable.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Clasificacion {
    /// Nombre amigable si el ejecutable está en el catálogo.
    pub nombre: Option<String>,
    pub categoria: String,
    pub explicacion: String,
    pub semaforo: Semaforo,
}

/// Clasifica un ejecutable por su nombre (`chrome.exe`) y, si se conoce, su ruta.
///
/// Reglas, en orden:
/// 1. Si está en el catálogo, manda el catálogo.
/// 2. Si no sabemos dónde está (Windows no nos deja leer la ruta) o está dentro de
///    la carpeta de Windows, es del sistema o de otro usuario: rojo.
/// 3. Cualquier otro programa desconocido: amarillo.
pub fn clasificar(exe: &str, ruta: Option<&Path>) -> Clasificacion {
    if let Some(e) = CATALOGO.get(&exe.to_lowercase()) {
        return Clasificacion {
            nombre: Some(e.nombre.clone()),
            categoria: e.categoria.clone(),
            explicacion: e.explicacion.clone(),
            semaforo: e.semaforo,
        };
    }
    let del_sistema = match ruta {
        None => cfg!(windows),
        Some(r) => en_carpeta_windows(r),
    };
    if del_sistema {
        Clasificacion {
            nombre: None,
            categoria: "sistema".into(),
            explicacion: "Parte de Windows o de otro usuario de la PC. Mejor no tocarlo.".into(),
            semaforo: Semaforo::Rojo,
        }
    } else {
        Clasificacion {
            nombre: None,
            categoria: "otro".into(),
            explicacion: "No está en nuestra lista. Si no sabés qué es, buscá su nombre antes de cerrarlo."
                .into(),
            semaforo: Semaforo::Amarillo,
        }
    }
}

fn en_carpeta_windows(ruta: &Path) -> bool {
    if !cfg!(windows) {
        return false;
    }
    let raiz = std::env::var("SystemRoot").unwrap_or_else(|_| r"C:\Windows".into());
    let raiz = format!("{}\\", raiz.trim_end_matches('\\')).to_lowercase();
    ruta.to_string_lossy().to_lowercase().starts_with(&raiz)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn el_catalogo_carga_y_no_tiene_repetidos() {
        let lista: Vec<Entrada> = serde_json::from_str(include_str!("catalogo.json")).unwrap();
        assert_eq!(lista.len(), CATALOGO.len(), "hay ejecutables repetidos en catalogo.json");
        assert!(lista.iter().all(|e| !e.nombre.is_empty() && !e.explicacion.is_empty()));
    }

    #[test]
    fn los_procesos_criticos_son_rojos() {
        for exe in ["svchost.exe", "csrss.exe", "lsass.exe", "winlogon.exe", "explorer.exe", "MsMpEng.exe"] {
            assert_eq!(clasificar(exe, None).semaforo, Semaforo::Rojo, "{exe}");
        }
    }

    #[test]
    fn los_componentes_web_y_de_consola_son_compartidos() {
        assert!(es_compartido("msedgewebview2.exe"));
        assert!(es_compartido("Conhost.exe"));
        assert!(!es_compartido("chrome.exe"));
        assert!(!es_compartido("desconocido.exe"));
    }

    #[test]
    fn busca_sin_importar_mayusculas() {
        let c = clasificar("CHROME.EXE", None);
        assert_eq!(c.nombre.as_deref(), Some("Google Chrome"));
        assert_eq!(c.semaforo, Semaforo::Verde);
    }

    #[test]
    fn un_programa_desconocido_fuera_de_windows_es_amarillo() {
        let c = clasificar("mi-programa.exe", Some(Path::new("/opt/mi-programa")));
        assert_eq!(c.semaforo, Semaforo::Amarillo);
        assert!(c.nombre.is_none());
    }
}
