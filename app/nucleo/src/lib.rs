//! Lógica de Caudal, independiente de la interfaz.
//!
//! Todo lo que se puede decidir sin tocar el sistema (clasificar, agrupar,
//! interpretar valores del registro) es puro y tiene tests. El acceso a la API
//! de Windows vive en `win` y solo compila en Windows.

pub mod ajustes;
pub mod arranque;
pub mod catalogo;
pub mod error;
pub mod limpieza;
pub mod paquetes;
pub mod procesos;
pub mod sistema;
pub(crate) mod win;

pub use error::{Error, Resultado};
pub use sistema::{Cierre, EstadoSistema, Sistema};

/// ¿La app está corriendo como administrador?
pub fn es_admin() -> bool {
    win::es_admin()
}

/// Vuelve a abrir la app como administrador (cartel de UAC).
pub fn reiniciar_como_admin() -> Resultado<()> {
    win::reiniciar_como_admin()
}
