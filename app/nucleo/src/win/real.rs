//! Implementación para Windows. Cada función es un adaptador fino: lee o
//! escribe en el sistema y deja las decisiones a la parte pura del núcleo.

use crate::{
    Error, Resultado,
    ajustes::{Escritura, Raiz, paquete_valido},
    arranque::{
        Origen, ProgramaInicio, esta_habilitado, nuevo_estado_de_tarea, separar_tarea, tarea_activa,
        valor_aprobado,
    },
    limpieza::Medicion,
};
use std::{fs, io, path::Path, path::PathBuf, time::SystemTime};
use windows::{
    Win32::{
        Foundation::{HWND, LPARAM, WPARAM},
        Storage::FileSystem::{GetFileVersionInfoSizeW, GetFileVersionInfoW, VerQueryValueW},
        UI::{
            Shell::{
                IsUserAnAdmin, SHERB_NOCONFIRMATION, SHERB_NOPROGRESSUI, SHERB_NOSOUND, SHEmptyRecycleBinW,
                SHQUERYRBINFO, SHQueryRecycleBinW, ShellExecuteW,
            },
            WindowsAndMessaging::{
                EnumWindows, GetWindowThreadProcessId, IsWindowVisible, PostMessageW, SW_SHOWNORMAL, WM_CLOSE,
            },
        },
    },
    core::{BOOL, HSTRING, PCWSTR, w},
};
use winreg::{
    RegKey, RegValue,
    enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE, KEY_READ, KEY_WRITE, RegType::REG_BINARY},
};

// ---------------------------------------------------------------- procesos

/// La descripción guardada en el `.exe` («Google Chrome», «Spotify»...).
pub fn descripcion_del_exe(ruta: &Path) -> Option<String> {
    let ruta = HSTRING::from(ruta);
    // SAFETY: el búfer tiene el tamaño que pide Windows y vive mientras se leen los punteros.
    unsafe {
        let tam = GetFileVersionInfoSizeW(&ruta, None);
        if tam == 0 {
            return None;
        }
        let mut info = vec![0u8; tam as usize];
        GetFileVersionInfoW(&ruta, None, tam, info.as_mut_ptr().cast()).ok()?;
        let (idioma, pagina) = traduccion(&info).unwrap_or((0x0409, 0x04B0));
        let consulta = format!(r"\StringFileInfo\{idioma:04x}{pagina:04x}\FileDescription");
        let (ptr, largo) = consultar(&info, &consulta)?;
        let texto = std::slice::from_raw_parts(ptr.cast::<u16>(), largo as usize);
        let texto = String::from_utf16_lossy(texto).trim_end_matches('\0').trim().to_string();
        (!texto.is_empty()).then_some(texto)
    }
}

unsafe fn traduccion(info: &[u8]) -> Option<(u16, u16)> {
    let (ptr, largo) = unsafe { consultar(info, r"\VarFileInfo\Translation") }?;
    (largo >= 4).then(|| {
        let par = unsafe { std::slice::from_raw_parts(ptr.cast::<u16>(), 2) };
        (par[0], par[1])
    })
}

unsafe fn consultar(info: &[u8], consulta: &str) -> Option<(*mut core::ffi::c_void, u32)> {
    let mut ptr = std::ptr::null_mut();
    let mut largo = 0u32;
    let ok = unsafe { VerQueryValueW(info.as_ptr().cast(), &HSTRING::from(consulta), &mut ptr, &mut largo) };
    (ok.as_bool() && largo > 0).then_some((ptr, largo))
}

/// Le pide a cada ventana visible de esos procesos que se cierre (como tocar
/// la X). Devuelve `false` si no tenían ventanas.
pub fn pedir_cierre(pids: &[u32]) -> bool {
    struct Busqueda<'a> {
        pids: &'a [u32],
        ventanas: Vec<HWND>,
    }

    unsafe extern "system" fn visitar(ventana: HWND, datos: LPARAM) -> BOOL {
        // SAFETY: `datos` apunta a la `Busqueda` que vive durante todo `EnumWindows`.
        let busqueda = unsafe { &mut *(datos.0 as *mut Busqueda) };
        let mut pid = 0u32;
        unsafe { GetWindowThreadProcessId(ventana, Some(&mut pid)) };
        if busqueda.pids.contains(&pid) && unsafe { IsWindowVisible(ventana) }.as_bool() {
            busqueda.ventanas.push(ventana);
        }
        true.into()
    }

    let mut busqueda = Busqueda { pids, ventanas: Vec::new() };
    // SAFETY: el puntero a `busqueda` es válido hasta que vuelve `EnumWindows`.
    let _ = unsafe { EnumWindows(Some(visitar), LPARAM(&mut busqueda as *mut Busqueda as isize)) };
    for ventana in &busqueda.ventanas {
        let _ = unsafe { PostMessageW(Some(*ventana), WM_CLOSE, WPARAM(0), LPARAM(0)) };
    }
    !busqueda.ventanas.is_empty()
}

// ---------------------------------------------------------------- arranque

const RUN: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
const RUN32: &str = r"Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Run";
const APROBADO: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved";
const TAREAS_DE_APPS: &str =
    r"Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\SystemAppData";

enum Fuente {
    Registro(&'static str),
    Carpeta(PathBuf),
}

/// Dónde se lee cada origen y dónde guarda Windows si está habilitado.
fn ubicacion(origen: Origen) -> Option<(RegKey, Fuente, &'static str)> {
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let hklm = RegKey::predef(HKEY_LOCAL_MACHINE);
    let carpeta = |var: &str, resto: &str| {
        Fuente::Carpeta(PathBuf::from(std::env::var_os(var).unwrap_or_default()).join(resto))
    };
    Some(match origen {
        Origen::RegistroUsuario => (hkcu, Fuente::Registro(RUN), "Run"),
        Origen::RegistroEquipo => (hklm, Fuente::Registro(RUN), "Run"),
        Origen::RegistroEquipo32 => (hklm, Fuente::Registro(RUN32), "Run32"),
        Origen::CarpetaUsuario => {
            (hkcu, carpeta("APPDATA", r"Microsoft\Windows\Start Menu\Programs\Startup"), "StartupFolder")
        }
        Origen::CarpetaEquipo => {
            (hklm, carpeta("ProgramData", r"Microsoft\Windows\Start Menu\Programs\StartUp"), "StartupFolder")
        }
        Origen::TareaDeApp => return None,
    })
}

/// `(nombre del valor o archivo, comando)` de un origen.
fn entradas(raiz: &RegKey, fuente: &Fuente) -> Vec<(String, String)> {
    match fuente {
        Fuente::Registro(ruta) => raiz
            .open_subkey(ruta)
            .map(|clave| {
                clave
                    .enum_values()
                    .flatten()
                    // El valor «(Predeterminado)» no tiene nombre: no es un programa.
                    .filter(|(nombre, _)| !nombre.is_empty())
                    .filter_map(|(nombre, _)| clave.get_value::<String, _>(&nombre).ok().map(|c| (nombre, c)))
                    .collect()
            })
            .unwrap_or_default(),
        Fuente::Carpeta(dir) => fs::read_dir(dir)
            .map(|it| {
                it.flatten()
                    .map(|e| (e.file_name().to_string_lossy().into_owned(), e.path().display().to_string()))
                    .filter(|(nombre, _)| !nombre.eq_ignore_ascii_case("desktop.ini"))
                    .collect()
            })
            .unwrap_or_default(),
    }
}

pub fn listar_arranque() -> Resultado<Vec<ProgramaInicio>> {
    let mut programas = Vec::new();
    for origen in Origen::CLASICOS {
        let Some((raiz, fuente, sub)) = ubicacion(origen) else { continue };
        let aprobados = raiz.open_subkey(format!(r"{APROBADO}\{sub}")).ok();
        for (valor, comando) in entradas(&raiz, &fuente) {
            let bytes = aprobados.as_ref().and_then(|k| k.get_raw_value(&valor).ok());
            let habilitado = esta_habilitado(bytes.as_ref().map(|v| v.bytes.as_ref()));
            programas.push(ProgramaInicio::nuevo(origen, &valor, &comando, habilitado));
        }
    }
    for (familia, tarea, estado) in tareas_de_apps() {
        programas.push(ProgramaInicio::de_tarea(&familia, &tarea, tarea_activa(estado)));
    }
    Ok(programas)
}

fn tareas_de_apps() -> Vec<(String, String, u32)> {
    let Ok(raiz) = RegKey::predef(HKEY_CURRENT_USER).open_subkey(TAREAS_DE_APPS) else { return Vec::new() };
    let mut tareas = Vec::new();
    for familia in raiz.enum_keys().flatten() {
        let Ok(clave) = raiz.open_subkey(&familia) else { continue };
        for tarea in clave.enum_keys().flatten() {
            if let Some(estado) =
                clave.open_subkey(&tarea).ok().and_then(|t| t.get_value::<u32, _>("State").ok())
            {
                tareas.push((familia.clone(), tarea, estado));
            }
        }
    }
    tareas
}

fn cambiar_tarea(valor: &str, habilitar: bool) -> Resultado<()> {
    let no_encontrada = || Error::NoEncontrado(valor.to_string());
    let (familia, tarea) = separar_tarea(valor).ok_or_else(no_encontrada)?;
    let clave = RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey_with_flags(format!(r"{TAREAS_DE_APPS}\{familia}\{tarea}"), KEY_READ | KEY_WRITE)
        .map_err(|_| no_encontrada())?;
    let actual: u32 = clave.get_value("State").map_err(|_| no_encontrada())?;
    let nuevo = nuevo_estado_de_tarea(actual, habilitar)?;
    clave.set_value("State", &nuevo).map_err(error_de_registro)?;
    match clave.get_value::<u32, _>("State") {
        Ok(leido) if leido == nuevo => Ok(()),
        _ => Err(Error::NoSeAplico),
    }
}

/// Habilita o deshabilita igual que el Administrador de tareas: no borra la
/// entrada, solo marca su estado en `StartupApproved`. Es reversible.
pub fn cambiar_arranque(origen: Origen, valor: &str, habilitar: bool) -> Resultado<()> {
    let Some((raiz, fuente, sub)) = ubicacion(origen) else { return cambiar_tarea(valor, habilitar) };
    if !entradas(&raiz, &fuente).iter().any(|(v, _)| v == valor) {
        return Err(Error::NoEncontrado(valor.to_string()));
    }
    let (clave, _) = raiz.create_subkey(format!(r"{APROBADO}\{sub}")).map_err(error_de_registro)?;
    let bytes = valor_aprobado(habilitar, SystemTime::now()).to_vec();
    clave
        .set_raw_value(valor, &RegValue { bytes: bytes.into(), vtype: REG_BINARY })
        .map_err(error_de_registro)
}

fn error_de_registro(e: io::Error) -> Error {
    if e.kind() == io::ErrorKind::PermissionDenied { Error::RequiereAdmin } else { Error::Io(e) }
}

// ---------------------------------------------------------------- papelera

pub fn medir_papelera() -> Option<Medicion> {
    let mut info = SHQUERYRBINFO { cbSize: size_of::<SHQUERYRBINFO>() as u32, ..Default::default() };
    // SAFETY: `info` tiene el tamaño correcto declarado en `cbSize`.
    unsafe { SHQueryRecycleBinW(PCWSTR::null(), &mut info) }.ok()?;
    Some(Medicion { bytes: info.i64Size.max(0) as u64, archivos: info.i64NumItems.max(0) as u64 })
}

pub fn vaciar_papelera() -> Resultado<Medicion> {
    let antes = medir_papelera().unwrap_or_default();
    if antes.archivos == 0 {
        return Ok(antes);
    }
    // SAFETY: sin ventana dueña y para todas las unidades (ruta nula).
    unsafe {
        SHEmptyRecycleBinW(None, PCWSTR::null(), SHERB_NOCONFIRMATION | SHERB_NOPROGRESSUI | SHERB_NOSOUND)
    }
    .map_err(|e| Error::Io(io::Error::from(e)))?;
    Ok(antes)
}

// ---------------------------------------------------------------- permisos

pub fn es_admin() -> bool {
    // SAFETY: no recibe parámetros.
    unsafe { IsUserAnAdmin() }.as_bool()
}

/// Vuelve a abrir la app pidiendo administrador (aparece el cartel de UAC).
/// Si la persona dice que no, devuelve `RequiereAdmin`.
pub fn reiniciar_como_admin() -> Resultado<()> {
    let exe = HSTRING::from(std::env::current_exe()?.as_path());
    // SAFETY: todas las cadenas viven hasta que vuelve la llamada.
    let r = unsafe { ShellExecuteW(None, w!("runas"), &exe, PCWSTR::null(), PCWSTR::null(), SW_SHOWNORMAL) };
    // ShellExecuteW devuelve un valor mayor a 32 si pudo abrir el programa.
    if (r.0 as isize) <= 32 {
        return Err(Error::RequiereAdmin);
    }
    Ok(())
}

// ---------------------------------------------------------------- ajustes

fn raiz(r: Raiz) -> RegKey {
    match r {
        Raiz::Usuario => RegKey::predef(HKEY_CURRENT_USER),
        Raiz::Equipo => RegKey::predef(HKEY_LOCAL_MACHINE),
    }
}

pub fn leer_dword(r: Raiz, clave: &str, valor: &str) -> Option<u32> {
    raiz(r).open_subkey(clave).ok()?.get_value::<u32, _>(valor).ok()
}

pub fn escribir(escrituras: &[Escritura]) -> Resultado<()> {
    for e in escrituras {
        match e {
            Escritura::Poner { raiz: r, clave, valor, dato } => {
                let (k, _) = raiz(*r).create_subkey(clave).map_err(error_de_registro)?;
                k.set_value(valor, dato).map_err(error_de_registro)?;
            }
            Escritura::Borrar { raiz: r, clave, valor } => {
                let borrado = raiz(*r)
                    .open_subkey_with_flags(clave, winreg::enums::KEY_SET_VALUE)
                    .and_then(|k| k.delete_value(valor));
                match borrado {
                    Ok(()) => {}
                    // Si ya no estaba, el resultado es el mismo: está borrado.
                    Err(e) if e.kind() == io::ErrorKind::NotFound => {}
                    Err(e) => return Err(error_de_registro(e)),
                }
            }
        }
    }
    Ok(())
}

/// Corre un comando de PowerShell sin abrir ventana. Solo se usa con nombres
/// de paquete validados por `paquete_valido`.
fn powershell(comando: &str) -> Resultado<String> {
    use std::os::windows::process::CommandExt;
    const SIN_VENTANA: u32 = 0x0800_0000;
    let windows = std::env::var_os("SystemRoot").map_or_else(|| PathBuf::from(r"C:\Windows"), PathBuf::from);
    let salida = std::process::Command::new(windows.join(r"System32\WindowsPowerShell\v1.0\powershell.exe"))
        .args(["-NoProfile", "-NonInteractive", "-Command", comando])
        .creation_flags(SIN_VENTANA)
        .output()?;
    if !salida.status.success() {
        let detalle = String::from_utf8_lossy(&salida.stderr).trim().to_string();
        return Err(Error::Io(io::Error::other(detalle)));
    }
    Ok(String::from_utf8_lossy(&salida.stdout).into_owned())
}

fn validar(paquete: &str) -> Resultado<()> {
    if paquete_valido(paquete) { Ok(()) } else { Err(Error::NoEncontrado(paquete.to_string())) }
}

pub fn app_instalada(paquete: &str) -> Resultado<bool> {
    validar(paquete)?;
    let nombres =
        powershell(&format!("Get-AppxPackage -Name '{paquete}' | Select-Object -ExpandProperty Name"))?;
    Ok(!nombres.trim().is_empty())
}

pub fn desinstalar_app(paquete: &str) -> Resultado<()> {
    validar(paquete)?;
    powershell(&format!("Get-AppxPackage -Name '{paquete}' | Remove-AppxPackage -ErrorAction Stop"))
        .map(|_| ())
}

/// Abre un enlace con el programa que Windows tenga asignado (por ejemplo, la Tienda).
pub fn abrir(url: &str) -> Resultado<()> {
    // SAFETY: las cadenas viven hasta que vuelve la llamada.
    let r = unsafe {
        ShellExecuteW(None, w!("open"), &HSTRING::from(url), PCWSTR::null(), PCWSTR::null(), SW_SHOWNORMAL)
    };
    if (r.0 as isize) <= 32 {
        return Err(Error::Io(io::Error::other("Windows no pudo abrir el enlace")));
    }
    Ok(())
}

/// Estos tests corren solo en Windows (en el CI): prueban contra el sistema de verdad.
#[cfg(test)]
mod tests {
    use super::*;
    use crate::arranque;
    use winreg::enums::KEY_SET_VALUE;

    const PRUEBA: &str = "Caudal-Prueba";

    /// Borra la entrada de prueba al terminar, aunque el test falle.
    struct BorrarAlTerminar;

    impl Drop for BorrarAlTerminar {
        fn drop(&mut self) {
            let hkcu = RegKey::predef(HKEY_CURRENT_USER);
            for clave in [RUN.to_string(), format!(r"{APROBADO}\Run")] {
                if let Ok(k) = hkcu.open_subkey_with_flags(clave, KEY_SET_VALUE) {
                    let _ = k.delete_value(PRUEBA);
                }
            }
        }
    }

    fn programa_de_prueba() -> Option<ProgramaInicio> {
        let id = arranque::id(Origen::RegistroUsuario, PRUEBA);
        listar_arranque().unwrap().into_iter().find(|p| p.id == id)
    }

    #[test]
    fn desactivar_y_reactivar_un_programa_de_inicio_en_el_registro_real() {
        let _borrar = BorrarAlTerminar;
        let (run, _) = RegKey::predef(HKEY_CURRENT_USER).create_subkey(RUN).unwrap();
        run.set_value(PRUEBA, &r#""C:\Windows\System32\cmd.exe" /c exit"#.to_string()).unwrap();
        assert!(programa_de_prueba().unwrap().habilitado);

        cambiar_arranque(Origen::RegistroUsuario, PRUEBA, false).unwrap();
        assert!(!programa_de_prueba().unwrap().habilitado);
        assert!(run.get_value::<String, _>(PRUEBA).is_ok(), "desactivar no tiene que borrar la entrada");

        cambiar_arranque(Origen::RegistroUsuario, PRUEBA, true).unwrap();
        assert!(programa_de_prueba().unwrap().habilitado);
    }

    const FAMILIA_DE_PRUEBA: &str = "Caudal.Prueba_caudal0000000";
    const TAREA_DE_PRUEBA: &str = "TareaDePrueba";

    struct BorrarTareaAlTerminar;

    impl Drop for BorrarTareaAlTerminar {
        fn drop(&mut self) {
            if let Ok(raiz) =
                RegKey::predef(HKEY_CURRENT_USER).open_subkey_with_flags(TAREAS_DE_APPS, KEY_WRITE)
            {
                let _ = raiz.delete_subkey_all(FAMILIA_DE_PRUEBA);
            }
        }
    }

    fn tarea_de_prueba() -> Option<ProgramaInicio> {
        let id = arranque::id(Origen::TareaDeApp, &format!(r"{FAMILIA_DE_PRUEBA}\{TAREA_DE_PRUEBA}"));
        listar_arranque().unwrap().into_iter().find(|p| p.id == id)
    }

    #[test]
    fn desactivar_y_reactivar_la_tarea_de_inicio_de_una_app_de_la_store_en_el_registro_real() {
        let _borrar = BorrarTareaAlTerminar;
        let (clave, _) = RegKey::predef(HKEY_CURRENT_USER)
            .create_subkey(format!(r"{TAREAS_DE_APPS}\{FAMILIA_DE_PRUEBA}\{TAREA_DE_PRUEBA}"))
            .unwrap();
        clave.set_value("State", &2u32).unwrap();
        let tarea = tarea_de_prueba().unwrap();
        assert!(tarea.habilitado);
        assert!(!tarea.requiere_admin);

        let valor = format!(r"{FAMILIA_DE_PRUEBA}\{TAREA_DE_PRUEBA}");
        cambiar_arranque(Origen::TareaDeApp, &valor, false).unwrap();
        assert!(!tarea_de_prueba().unwrap().habilitado);
        assert_eq!(clave.get_value::<u32, _>("State").unwrap(), 1);

        cambiar_arranque(Origen::TareaDeApp, &valor, true).unwrap();
        assert!(tarea_de_prueba().unwrap().habilitado);

        clave.set_value("State", &3u32).unwrap();
        assert!(matches!(cambiar_arranque(Origen::TareaDeApp, &valor, true), Err(Error::NoSeAplico)));
        assert_eq!(clave.get_value::<u32, _>("State").unwrap(), 3);
    }

    #[test]
    fn no_cambia_una_tarea_que_no_existe() {
        let r = cambiar_arranque(Origen::TareaDeApp, r"Caudal.NoExiste_x\Tarea", false);
        assert!(matches!(r, Err(Error::NoEncontrado(_))));
    }

    #[test]
    fn no_cambia_un_programa_que_no_existe() {
        let r = cambiar_arranque(Origen::RegistroUsuario, "Caudal-NoExiste", false);
        assert!(matches!(r, Err(Error::NoEncontrado(_))));
    }

    #[test]
    fn lee_la_descripcion_de_un_exe_de_windows() {
        let cmd = PathBuf::from(std::env::var_os("SystemRoot").unwrap()).join(r"System32\cmd.exe");
        assert!(descripcion_del_exe(&cmd).is_some_and(|d| !d.is_empty()));
    }

    #[test]
    fn powershell_responde_que_un_paquete_inexistente_no_esta_instalado() {
        assert!(!app_instalada("Caudal.PaqueteQueNoExiste").unwrap());
    }
}
