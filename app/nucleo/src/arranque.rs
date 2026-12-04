//! Programas que arrancan con Windows.
//!
//! La parte pura (entender un comando, leer y escribir el estado «habilitado»)
//! vive acá y se testea en cualquier sistema. El acceso al registro está en
//! [`crate::win::arranque`] y solo compila en Windows.

use crate::{
    Error, Resultado,
    catalogo::{self, Semaforo},
    win,
};
use serde::Serialize;
use std::time::{SystemTime, UNIX_EPOCH};

/// Dónde está registrado un programa de inicio.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Origen {
    /// `HKCU\…\Run`: solo el usuario actual.
    RegistroUsuario,
    /// `HKLM\…\Run`: todos los usuarios.
    RegistroEquipo,
    /// `HKLM\WOW6432Node\…\Run`: programas de 32 bits, todos los usuarios.
    RegistroEquipo32,
    /// Carpeta *Inicio* del usuario.
    CarpetaUsuario,
    /// Carpeta *Inicio* común a todos los usuarios.
    CarpetaEquipo,
    TareaDeApp,
}

impl Origen {
    pub const CLASICOS: [Origen; 5] = [
        Origen::RegistroUsuario,
        Origen::RegistroEquipo,
        Origen::RegistroEquipo32,
        Origen::CarpetaUsuario,
        Origen::CarpetaEquipo,
    ];

    const TODOS: [Origen; 6] = [
        Origen::RegistroUsuario,
        Origen::RegistroEquipo,
        Origen::RegistroEquipo32,
        Origen::CarpetaUsuario,
        Origen::CarpetaEquipo,
        Origen::TareaDeApp,
    ];

    /// Cambiar un programa de todos los usuarios necesita administrador.
    pub fn requiere_admin(self) -> bool {
        !matches!(self, Origen::RegistroUsuario | Origen::CarpetaUsuario | Origen::TareaDeApp)
    }

    fn clave(self) -> &'static str {
        match self {
            Origen::RegistroUsuario => "ru",
            Origen::RegistroEquipo => "re",
            Origen::RegistroEquipo32 => "r32",
            Origen::CarpetaUsuario => "cu",
            Origen::CarpetaEquipo => "ce",
            Origen::TareaDeApp => "ta",
        }
    }

    fn desde_clave(clave: &str) -> Option<Origen> {
        Origen::TODOS.into_iter().find(|o| o.clave() == clave)
    }
}

/// Un programa de inicio tal como lo ve el frontend.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProgramaInicio {
    pub id: String,
    pub nombre: String,
    pub comando: String,
    pub origen: Origen,
    pub habilitado: bool,
    pub requiere_admin: bool,
    pub categoria: String,
    pub explicacion: String,
    pub semaforo: Semaforo,
    pub identidad: Option<String>,
}

impl ProgramaInicio {
    /// Arma la entrada a partir de lo leído del registro o de la carpeta.
    /// `valor` es el nombre de la entrada (`OneDrive`) o del archivo (`Spotify.lnk`).
    pub fn nuevo(origen: Origen, valor: &str, comando: &str, habilitado: bool) -> Self {
        let exe = exe_de_comando(comando);
        let c = catalogo::clasificar(exe.as_deref().unwrap_or(valor), None);
        // En el arranque, un programa desconocido nunca es rojo: lo puso un
        // instalador, no Windows. Desactivarlo es reversible.
        let semaforo = if c.nombre.is_none() { Semaforo::Amarillo } else { c.semaforo };
        let nombre = c.nombre.unwrap_or_else(|| nombre_legible(valor));
        ProgramaInicio {
            id: id(origen, valor),
            nombre,
            comando: comando.to_string(),
            origen,
            habilitado,
            requiere_admin: origen.requiere_admin(),
            categoria: if semaforo == c.semaforo { c.categoria } else { "otro".into() },
            explicacion: if semaforo == c.semaforo {
                c.explicacion
            } else {
                "Lo agregó un programa que instalaste. Desactivarlo no lo borra.".into()
            },
            semaforo,
            identidad: exe.filter(|e| e.to_ascii_lowercase().ends_with(".exe")).map(|e| e.to_lowercase()),
        }
    }

    pub fn de_tarea(familia: &str, tarea: &str, habilitado: bool) -> Self {
        let c = catalogo::clasificar_paquete(familia);
        ProgramaInicio {
            id: id(Origen::TareaDeApp, &format!("{familia}\\{tarea}")),
            nombre: c.nombre.unwrap_or_else(|| nombre_de_paquete(familia)),
            comando: familia.to_string(),
            origen: Origen::TareaDeApp,
            habilitado,
            requiere_admin: Origen::TareaDeApp.requiere_admin(),
            categoria: c.categoria,
            explicacion: c.explicacion,
            semaforo: c.semaforo,
            identidad: Some(familia.to_lowercase()),
        }
    }
}

fn nombre_de_paquete(familia: &str) -> String {
    let nombre = familia.split('_').next().unwrap_or(familia);
    nombre.rsplit('.').next().unwrap_or(nombre).to_string()
}

const TAREA_APAGADA_POR_EL_USUARIO: u32 = 1;
const TAREA_ACTIVA: u32 = 2;
const TAREA_APAGADA_POR_DIRECTIVA: u32 = 3;
const TAREA_ACTIVA_POR_DIRECTIVA: u32 = 4;

pub fn tarea_activa(estado: u32) -> bool {
    matches!(estado, TAREA_ACTIVA | TAREA_ACTIVA_POR_DIRECTIVA)
}

pub fn nuevo_estado_de_tarea(actual: u32, habilitar: bool) -> Resultado<u32> {
    if matches!(actual, TAREA_APAGADA_POR_DIRECTIVA | TAREA_ACTIVA_POR_DIRECTIVA) {
        return Err(Error::NoSeAplico);
    }
    Ok(if habilitar { TAREA_ACTIVA } else { TAREA_APAGADA_POR_EL_USUARIO })
}

pub fn separar_tarea(valor: &str) -> Option<(&str, &str)> {
    let (familia, tarea) = valor.split_once('\\')?;
    (!familia.is_empty() && !tarea.is_empty()).then_some((familia, tarea))
}

/// Todos los programas que arrancan con Windows (vacío fuera de Windows).
pub fn listar() -> Resultado<Vec<ProgramaInicio>> {
    win::listar_arranque()
}

/// Habilita o deshabilita un programa de inicio por su `id`.
pub fn cambiar(id: &str, habilitar: bool) -> Resultado<()> {
    let (origen, valor) = separar_id(id).ok_or_else(|| Error::NoEncontrado(id.to_string()))?;
    win::cambiar_arranque(origen, valor, habilitar)
}

/// Identificador estable: `origen|nombre del valor`.
pub fn id(origen: Origen, valor: &str) -> String {
    format!("{}|{}", origen.clave(), valor)
}

/// Inversa de [`id`]. Devuelve `None` si el id no tiene el formato esperado.
pub fn separar_id(id: &str) -> Option<(Origen, &str)> {
    let (clave, valor) = id.split_once('|')?;
    let origen = Origen::desde_clave(clave)?;
    (!valor.is_empty()).then_some((origen, valor))
}

/// Saca el nombre del ejecutable de una línea de comando de Windows.
///
/// `"C:\Program Files\Spotify\Spotify.exe" --minimized` → `Spotify.exe`
pub fn exe_de_comando(comando: &str) -> Option<String> {
    let comando = comando.trim();
    let ruta = match comando.strip_prefix('"') {
        Some(resto) => resto.split('"').next()?,
        None => match comando.to_ascii_lowercase().find(".exe") {
            Some(i) => &comando[..i + 4],
            None => comando.split_whitespace().next()?,
        },
    };
    let archivo = ruta.rsplit(['\\', '/']).next()?.trim();
    (!archivo.is_empty()).then(|| archivo.to_string())
}

/// `Spotify.lnk` → `Spotify`; `OneDriveSetup` queda igual.
fn nombre_legible(valor: &str) -> String {
    let sin_ext = valor.rsplit_once('.').filter(|(_, ext)| ext.len() <= 4).map_or(valor, |(base, _)| base);
    sin_ext.to_string()
}

/// Windows guarda en `StartupApproved` 12 bytes por programa. Si el primer
/// byte es par (o el valor no existe), el programa está habilitado.
pub fn esta_habilitado(aprobado: Option<&[u8]>) -> bool {
    aprobado.and_then(|b| b.first()).is_none_or(|b| b % 2 == 0)
}

/// Los 12 bytes que escribe el Administrador de tareas: `02` + ceros para
/// habilitar; `03` + la fecha (FILETIME) para deshabilitar.
pub fn valor_aprobado(habilitar: bool, ahora: SystemTime) -> [u8; 12] {
    let mut v = [0u8; 12];
    if habilitar {
        v[0] = 0x02;
    } else {
        v[0] = 0x03;
        v[4..].copy_from_slice(&filetime(ahora).to_le_bytes());
    }
    v
}

/// Intervalos de 100 ns desde el 1/1/1601, como cuenta Windows.
fn filetime(t: SystemTime) -> u64 {
    const SEGUNDOS_1601_A_1970: u64 = 11_644_473_600;
    let desde_1970 = t.duration_since(UNIX_EPOCH).unwrap_or_default();
    (desde_1970.as_secs() + SEGUNDOS_1601_A_1970) * 10_000_000 + u64::from(desde_1970.subsec_nanos() / 100)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;

    #[test]
    fn saca_el_exe_de_un_comando_entre_comillas() {
        let c = r#""C:\Program Files\Spotify\Spotify.exe" --minimized"#;
        assert_eq!(exe_de_comando(c).as_deref(), Some("Spotify.exe"));
    }

    #[test]
    fn saca_el_exe_de_un_comando_sin_comillas_con_espacios() {
        let c = r"C:\Program Files\Microsoft OneDrive\OneDrive.exe /background";
        assert_eq!(exe_de_comando(c).as_deref(), Some("OneDrive.exe"));
    }

    #[test]
    fn un_comando_vacio_no_tiene_exe() {
        assert_eq!(exe_de_comando("   "), None);
    }

    #[test]
    fn sin_valor_aprobado_esta_habilitado() {
        assert!(esta_habilitado(None));
    }

    #[test]
    fn el_primer_byte_impar_significa_deshabilitado() {
        assert!(!esta_habilitado(Some(&[0x03, 0, 0, 0])));
        assert!(esta_habilitado(Some(&[0x02, 0, 0, 0])));
        assert!(esta_habilitado(Some(&[0x06, 0, 0, 0])));
    }

    #[test]
    fn deshabilitar_y_habilitar_se_leen_de_vuelta() {
        let ahora = SystemTime::now();
        assert!(!esta_habilitado(Some(&valor_aprobado(false, ahora))));
        assert!(esta_habilitado(Some(&valor_aprobado(true, ahora))));
    }

    #[test]
    fn la_fecha_se_guarda_como_filetime() {
        // 1/1/1970 en FILETIME es 116444736000000000.
        let v = valor_aprobado(false, UNIX_EPOCH + Duration::from_secs(0));
        assert_eq!(u64::from_le_bytes(v[4..].try_into().unwrap()), 116_444_736_000_000_000);
    }

    #[test]
    fn el_id_va_y_vuelve() {
        let i = id(Origen::RegistroEquipo32, "Adobe|Sync");
        assert_eq!(separar_id(&i), Some((Origen::RegistroEquipo32, "Adobe|Sync")));
        assert_eq!(separar_id("xx|algo"), None);
        assert_eq!(separar_id("ru|"), None);
    }

    #[test]
    fn un_programa_conocido_usa_el_catalogo() {
        let p = ProgramaInicio::nuevo(
            Origen::RegistroUsuario,
            "Spotify",
            r#""C:\Users\ana\AppData\Roaming\Spotify\Spotify.exe" --autostart"#,
            true,
        );
        assert_eq!(p.nombre, "Spotify");
        assert_eq!(p.semaforo, Semaforo::Verde);
        assert!(!p.requiere_admin);
    }

    #[test]
    fn un_programa_desconocido_es_amarillo_y_usa_el_nombre_del_valor() {
        let p = ProgramaInicio::nuevo(Origen::CarpetaEquipo, "Mi Programa.lnk", "", false);
        assert_eq!(p.nombre, "Mi Programa");
        assert_eq!(p.semaforo, Semaforo::Amarillo);
        assert!(p.requiere_admin);
        assert!(!p.habilitado);
    }

    #[test]
    fn una_tarea_de_la_store_esta_activa_solo_con_estado_2_o_4() {
        assert!(tarea_activa(2));
        assert!(tarea_activa(4));
        for apagada in [0, 1, 3, 7] {
            assert!(!tarea_activa(apagada), "{apagada}");
        }
    }

    #[test]
    fn desactivar_una_tarea_escribe_lo_mismo_que_configuracion() {
        assert_eq!(nuevo_estado_de_tarea(2, false).unwrap(), 1);
        assert_eq!(nuevo_estado_de_tarea(1, true).unwrap(), 2);
        assert_eq!(nuevo_estado_de_tarea(0, true).unwrap(), 2);
    }

    #[test]
    fn una_tarea_manejada_por_una_directiva_no_se_toca() {
        for directiva in [3, 4] {
            assert!(matches!(nuevo_estado_de_tarea(directiva, false), Err(Error::NoSeAplico)));
            assert!(matches!(nuevo_estado_de_tarea(directiva, true), Err(Error::NoSeAplico)));
        }
    }

    #[test]
    fn una_tarea_de_la_store_conocida_usa_el_catalogo_y_no_pide_admin() {
        let p = ProgramaInicio::de_tarea("Microsoft.YourPhone_8wekyb3d8bbwe", "PhoneLinkStartup", true);
        assert_eq!(p.nombre, "Vincular a tu teléfono");
        assert_eq!(p.origen, Origen::TareaDeApp);
        assert_eq!(p.identidad.as_deref(), Some("microsoft.yourphone_8wekyb3d8bbwe"));
        assert!(!p.requiere_admin);
        assert!(p.habilitado);
        assert_eq!(
            separar_id(&p.id),
            Some((Origen::TareaDeApp, r"Microsoft.YourPhone_8wekyb3d8bbwe\PhoneLinkStartup"))
        );
    }

    #[test]
    fn una_tarea_de_la_store_desconocida_se_llama_como_su_paquete() {
        let p = ProgramaInicio::de_tarea("Fabricante.AppRara_abc123", "Inicio", false);
        assert_eq!(p.nombre, "AppRara");
        assert_eq!(p.semaforo, Semaforo::Amarillo);
    }

    #[test]
    fn el_valor_de_una_tarea_se_separa_en_familia_y_tarea() {
        assert_eq!(
            separar_tarea(r"Microsoft.YourPhone_8wekyb3d8bbwe\Tarea"),
            Some(("Microsoft.YourPhone_8wekyb3d8bbwe", "Tarea"))
        );
        assert_eq!(separar_tarea("sin-barra"), None);
        assert_eq!(separar_tarea(r"\Tarea"), None);
        assert_eq!(separar_tarea(r"Familia\"), None);
    }

    #[test]
    fn un_programa_comun_se_identifica_por_su_exe() {
        let p = ProgramaInicio::nuevo(
            Origen::RegistroUsuario,
            "Discord",
            r#""C:\Discord\Discord.exe" --start"#,
            true,
        );
        assert_eq!(p.identidad.as_deref(), Some("discord.exe"));
    }

    #[test]
    fn un_acceso_directo_no_tiene_identidad_porque_no_se_sabe_que_abre() {
        let p = ProgramaInicio::nuevo(
            Origen::CarpetaUsuario,
            "Notas.lnk",
            r"C:\Users\ana\Startup\Notas.lnk",
            true,
        );
        assert_eq!(p.identidad, None);
    }
}
