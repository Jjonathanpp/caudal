//! Capa delgada entre el frontend y el núcleo: cada comando recibe lo que
//! manda la interfaz, llama al núcleo y devuelve el resultado. La lógica de
//! negocio vive en el crate `nucleo`.

use nucleo::{
    Cierre, Error, EstadoSistema, Sistema,
    ajustes::{self, Ajustes},
    arranque::{self, ProgramaInicio},
    limpieza::{self, ResultadoLimpieza, Zona},
    procesos::App,
};
use std::{
    sync::Mutex,
    thread,
    time::{Duration, SystemTime},
};
use tauri::{AppHandle, Emitter, Manager, State};

const INTERVALO_MONITOR: Duration = Duration::from_secs(2);
const EVENTO_ESTADO: &str = "estado-sistema";

/// Un solo dueño del estado del sistema: los comandos y el monitor lo usan
/// de a uno por vez.
struct Estado(Mutex<Sistema>);

impl Estado {
    fn con<T>(&self, f: impl FnOnce(&mut Sistema) -> T) -> T {
        let mut sistema = self.0.lock().unwrap_or_else(|envenenado| envenenado.into_inner());
        f(&mut sistema)
    }
}

#[tauri::command]
async fn estado_sistema(estado: State<'_, Estado>) -> Result<EstadoSistema, Error> {
    Ok(estado.con(Sistema::estado))
}

#[tauri::command]
async fn listar_apps(estado: State<'_, Estado>) -> Result<Vec<App>, Error> {
    Ok(estado.con(Sistema::apps))
}

#[tauri::command]
async fn cerrar_app(estado: State<'_, Estado>, id: String, forzar: bool) -> Result<Cierre, Error> {
    estado.con(|s| s.cerrar_app(&id, forzar))
}

#[tauri::command]
async fn listar_arranque() -> Result<Vec<ProgramaInicio>, Error> {
    arranque::listar()
}

#[tauri::command]
async fn cambiar_arranque(id: String, habilitar: bool) -> Result<(), Error> {
    arranque::cambiar(&id, habilitar)
}

#[tauri::command]
async fn zonas_limpieza() -> Result<Vec<Zona>, Error> {
    Ok(limpieza::zonas(SystemTime::now()))
}

#[tauri::command]
async fn limpiar(ids: Vec<String>) -> Result<ResultadoLimpieza, Error> {
    limpieza::limpiar(&ids, SystemTime::now())
}

#[tauri::command]
async fn listar_ajustes(ajustes: State<'_, Ajustes>) -> Result<Vec<ajustes::Vista>, Error> {
    Ok(ajustes.listar())
}

#[tauri::command]
async fn aplicar_ajuste(ajustes: State<'_, Ajustes>, id: String) -> Result<(), Error> {
    ajustes.aplicar(&id)
}

#[tauri::command]
async fn deshacer_ajuste(ajustes: State<'_, Ajustes>, id: String) -> Result<(), Error> {
    ajustes.deshacer(&id)
}

#[tauri::command]
fn es_admin() -> bool {
    nucleo::es_admin()
}

#[tauri::command]
fn reiniciar_como_admin(app: AppHandle) -> Result<(), Error> {
    nucleo::reiniciar_como_admin()?;
    app.exit(0);
    Ok(())
}

/// Manda el estado de la PC al frontend cada 2 segundos, solo mientras la
/// ventana se ve: minimizada no gasta nada (RNF-02).
fn monitorear(app: AppHandle) {
    thread::spawn(move || {
        loop {
            thread::sleep(INTERVALO_MONITOR);
            if ventana_visible(&app) {
                let estado = app.state::<Estado>().con(Sistema::estado);
                let _ = app.emit(EVENTO_ESTADO, estado);
            }
        }
    });
}

fn ventana_visible(app: &AppHandle) -> bool {
    app.get_webview_window("main")
        .is_some_and(|w| w.is_visible().unwrap_or(false) && !w.is_minimized().unwrap_or(true))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let sistema = Sistema::nuevo().expect("no se pudo leer el estado de la PC");
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(Estado(Mutex::new(sistema)))
        .setup(|app| {
            let datos = app.path().app_data_dir()?;
            app.manage(Ajustes::new(datos.join("respaldo-ajustes.json")));
            monitorear(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            estado_sistema,
            listar_apps,
            cerrar_app,
            listar_arranque,
            cambiar_arranque,
            zonas_limpieza,
            limpiar,
            listar_ajustes,
            aplicar_ajuste,
            deshacer_ajuste,
            es_admin,
            reiniciar_como_admin,
        ])
        .run(tauri::generate_context!())
        .expect("no se pudo abrir la ventana");
}
