use crate::{
    Error, Resultado,
    ajustes::{Escritura, Raiz},
    arranque::{Origen, ProgramaInicio},
    limpieza::Medicion,
};
use std::path::Path;

pub fn descripcion_del_exe(_ruta: &Path) -> Option<String> {
    None
}

/// Sin ventanas que cerrar: quien llama termina el proceso directamente.
pub fn pedir_cierre(_pids: &[u32]) -> bool {
    false
}

pub fn listar_arranque() -> Resultado<Vec<ProgramaInicio>> {
    Ok(Vec::new())
}

pub fn cambiar_arranque(_origen: Origen, _valor: &str, _habilitar: bool) -> Resultado<()> {
    Err(Error::NoSoportado)
}

pub fn medir_papelera() -> Option<Medicion> {
    None
}

pub fn vaciar_papelera() -> Resultado<Medicion> {
    Err(Error::NoSoportado)
}

pub fn es_admin() -> bool {
    false
}

pub fn reiniciar_como_admin() -> Resultado<()> {
    Err(Error::NoSoportado)
}

pub fn leer_dword(_raiz: Raiz, _clave: &str, _valor: &str) -> Option<u32> {
    None
}

pub fn escribir(_escrituras: &[Escritura]) -> Resultado<()> {
    Err(Error::NoSoportado)
}

pub fn app_instalada(_paquete: &str) -> Resultado<bool> {
    Err(Error::NoSoportado)
}

pub fn desinstalar_app(_paquete: &str) -> Resultado<()> {
    Err(Error::NoSoportado)
}

pub fn abrir(_url: &str) -> Resultado<()> {
    Err(Error::NoSoportado)
}
