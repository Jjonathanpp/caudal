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
    #[serde(default, rename = "siSeCierra")]
    si_se_cierra: Option<String>,
    #[serde(default)]
    familia: Option<String>,
}

static CATALOGO: LazyLock<HashMap<String, Entrada>> = LazyLock::new(|| {
    let lista: Vec<Entrada> =
        serde_json::from_str(include_str!("catalogo.json")).expect("catalogo.json inválido");
    lista.into_iter().map(|e| (e.exe.to_lowercase(), e)).collect()
});

static FAMILIAS: LazyLock<HashMap<String, &'static Entrada>> = LazyLock::new(|| {
    CATALOGO.values().filter_map(|e| e.familia.as_ref().map(|f| (f.to_lowercase(), e))).collect()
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
    /// Qué dejaría de andar si se cerrara (solo procesos protegidos).
    pub si_se_cierra: Option<String>,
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
        return de_entrada(e);
    }
    let del_sistema = match ruta {
        None => cfg!(windows),
        Some(r) => en_carpeta_windows(r),
    };
    if del_sistema {
        Clasificacion {
            nombre: None,
            si_se_cierra: None,
            categoria: "sistema".into(),
            explicacion: "Parte de Windows o de otro usuario de la PC. Mejor no tocarlo.".into(),
            semaforo: Semaforo::Rojo,
        }
    } else {
        Clasificacion {
            nombre: None,
            si_se_cierra: None,
            categoria: "otro".into(),
            explicacion: "No está en nuestra lista. Si no sabés qué es, buscá su nombre antes de cerrarlo."
                .into(),
            semaforo: Semaforo::Amarillo,
        }
    }
}

pub fn clasificar_paquete(familia: &str) -> Clasificacion {
    FAMILIAS.get(&familia.to_lowercase()).map_or_else(
        || Clasificacion {
            nombre: None,
            si_se_cierra: None,
            categoria: "otro".into(),
            explicacion:
                "App de la Microsoft Store que no está en nuestra lista. Desactivarla no la desinstala."
                    .into(),
            semaforo: Semaforo::Amarillo,
        },
        |e| de_entrada(e),
    )
}

fn de_entrada(e: &Entrada) -> Clasificacion {
    Clasificacion {
        nombre: Some(e.nombre.clone()),
        si_se_cierra: e.si_se_cierra.clone(),
        categoria: e.categoria.clone(),
        explicacion: e.explicacion.clone(),
        semaforo: e.semaforo,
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
    fn los_protegidos_importantes_explican_que_pasa_si_se_cierran() {
        for exe in ["csrss.exe", "explorer.exe", "svchost.exe", "MsMpEng.exe", "msedgewebview2.exe"] {
            assert!(clasificar(exe, None).si_se_cierra.is_some_and(|t| !t.is_empty()), "{exe}");
        }
        assert_eq!(clasificar("chrome.exe", None).si_se_cierra, None);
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

    #[test]
    fn una_app_de_la_store_se_reconoce_por_su_familia_sin_importar_mayusculas() {
        let c = clasificar_paquete("microsoft.yourphone_8wekyb3d8bbwe");
        assert_eq!(c.nombre.as_deref(), Some("Vincular a tu teléfono"));
        assert_eq!(c.semaforo, Semaforo::Verde);
    }

    #[test]
    fn una_app_de_la_store_desconocida_es_amarilla_y_sin_nombre() {
        let c = clasificar_paquete("Fabricante.AppRara_abc123");
        assert_eq!(c.nombre, None);
        assert_eq!(c.semaforo, Semaforo::Amarillo);
    }

    #[test]
    fn no_hay_dos_entradas_con_la_misma_familia() {
        let lista: Vec<Entrada> = serde_json::from_str(include_str!("catalogo.json")).unwrap();
        let familias: Vec<_> = lista.iter().filter_map(|e| e.familia.as_deref()).collect();
        assert_eq!(familias.len(), FAMILIAS.len());
    }
}
