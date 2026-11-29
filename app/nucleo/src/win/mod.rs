//! Única puerta a la API de Windows.
//!
//! `real` habla con Windows; `simulado` es la versión para desarrollar en
//! Linux: no toca nada del sistema y devuelve «no hay» o «no soportado».
//! Las dos exponen exactamente las mismas funciones.

#[cfg(windows)]
mod real;
#[cfg(windows)]
pub use real::*;

#[cfg(not(windows))]
mod simulado;
#[cfg(not(windows))]
pub use simulado::*;
