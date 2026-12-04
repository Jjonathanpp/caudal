// Única puerta al backend. Dentro de la app usa los comandos de Tauri; en un
// navegador común (para diseñar la interfaz) usa datos de ejemplo.

import { getVersion } from "@tauri-apps/api/app";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";
import { version as versionDelPaquete } from "../package.json";
import * as demo from "./demo";
import type { Actualizacion } from "./dominio/actualizacion";
import type {
  Ajuste,
  App,
  Cierre,
  EstadoSistema,
  ProgramaInicio,
  ResultadoLimpieza,
  Zona,
} from "./dominio/tipos";

export const esDemo = !("__TAURI_INTERNALS__" in window);

function llamar<T>(comando: string, args?: Record<string, unknown>): Promise<T> {
  return esDemo ? demo.responder<T>(comando, args) : invoke<T>(comando, args);
}

export const api = {
  estadoSistema: () => llamar<EstadoSistema>("estado_sistema"),
  listarApps: () => llamar<App[]>("listar_apps"),
  cerrarApp: (id: string, forzar: boolean) => llamar<Cierre>("cerrar_app", { id, forzar }),
  listarArranque: () => llamar<ProgramaInicio[]>("listar_arranque"),
  cambiarArranque: (id: string, habilitar: boolean) =>
    llamar<void>("cambiar_arranque", { id, habilitar }),
  zonasLimpieza: () => llamar<Zona[]>("zonas_limpieza"),
  limpiar: (ids: string[]) => llamar<ResultadoLimpieza>("limpiar", { ids }),
  listarAjustes: () => llamar<Ajuste[]>("listar_ajustes"),
  aplicarAjuste: (id: string) => llamar<void>("aplicar_ajuste", { id }),
  deshacerAjuste: (id: string) => llamar<void>("deshacer_ajuste", { id }),
  esAdmin: () => llamar<boolean>("es_admin"),
  reiniciarComoAdmin: () => llamar<void>("reiniciar_como_admin"),
};

/** Recibe el estado de la PC cada 2 segundos. Devuelve la función para dejar de escuchar. */
export function escucharEstado(alRecibir: (e: EstadoSistema) => void): () => void {
  if (esDemo) return demo.escucharEstado(alRecibir);
  const pendiente = listen<EstadoSistema>("estado-sistema", (e) => alRecibir(e.payload));
  return () => void pendiente.then((dejar) => dejar());
}

export const actualizador = {
  versionActual: (): Promise<string> => (esDemo ? Promise.resolve(versionDelPaquete) : getVersion()),
  buscar: async (): Promise<Actualizacion | null> => {
    if (esDemo) return null;
    const nueva = await check();
    if (!nueva) return null;
    return {
      version: nueva.version,
      instalar: async (alProgresar) => {
        await nueva.downloadAndInstall(alProgresar);
        await relaunch();
      },
    };
  },
};
