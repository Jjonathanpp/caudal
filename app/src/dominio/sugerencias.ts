// Las hasta tres sugerencias de la pantalla Resumen. Solo proponen cosas
// seguras (semáforo verde) que la persona puede hacer sin administrador, y
// nada que no se pueda deshacer (la papelera nunca).

import { bytes } from "./formato";
import { PAPELERA } from "./limpieza";
import type { App, ProgramaInicio, Zona } from "./tipos";

export type Accion =
  | { tipo: "cerrarApp"; id: string }
  | { tipo: "desactivarInicio"; id: string }
  | { tipo: "limpiar"; ids: string[] };

export interface Sugerencia {
  titulo: string;
  detalle: string;
  etiqueta: string;
  accion: Accion;
  /** Pregunta antes de hacerlo, o `null` si es seguro o reversible. */
  confirmacion: string | null;
}

export interface Datos {
  apps: App[];
  arranque: ProgramaInicio[];
  zonas: Zona[];
}

/** Una app vale la pena cerrarla si usa al menos esto de RAM. */
export const RAM_MINIMA = 500 * 1024 ** 2;
/** Vale la pena limpiar si se libera al menos esto. */
export const LIMPIEZA_MINIMA = 100 * 1024 ** 2;

export function sugerencias({ apps, arranque, zonas }: Datos): Sugerencia[] {
  return [cerrarLaQueMasUsa(apps), desactivarUnInicio(arranque), limpiarLoQueSobra(zonas)].filter(
    (s): s is Sugerencia => s !== null,
  );
}

function cerrarLaQueMasUsa(apps: App[]): Sugerencia | null {
  const candidata = apps
    .filter((a) => a.semaforo === "verde" && a.ram >= RAM_MINIMA)
    .reduce<App | null>((mayor, a) => (mayor === null || a.ram > mayor.ram ? a : mayor), null);
  if (candidata === null) return null;
  return {
    titulo: `Cerrá ${candidata.nombre} si no lo estás usando`,
    detalle: `Está usando ${bytes(candidata.ram)} de memoria.`,
    etiqueta: "Cerrar",
    accion: { tipo: "cerrarApp", id: candidata.id },
    confirmacion: `¿Cerrar ${candidata.nombre}? Si tiene algo sin guardar, te lo va a preguntar antes.`,
  };
}

function desactivarUnInicio(arranque: ProgramaInicio[]): Sugerencia | null {
  const candidato = arranque.find((p) => p.habilitado && p.semaforo === "verde" && !p.requiereAdmin);
  if (candidato === undefined) return null;
  return {
    titulo: `Que ${candidato.nombre} no arranque con Windows`,
    detalle: "La PC va a prender más rápido. Lo podés volver a activar cuando quieras.",
    etiqueta: "Desactivar",
    accion: { tipo: "desactivarInicio", id: candidato.id },
    confirmacion: null,
  };
}

function limpiarLoQueSobra(zonas: Zona[]): Sugerencia | null {
  const conAlgo = zonas.filter((z) => z.id !== PAPELERA && z.medicion.bytes > 0);
  const total = conAlgo.reduce((suma, z) => suma + z.medicion.bytes, 0);
  if (total < LIMPIEZA_MINIMA) return null;
  return {
    titulo: `Liberá ${bytes(total)} de archivos temporales`,
    detalle: "Archivos que los programas dejaron hace más de un día. No toca tus documentos ni la papelera.",
    etiqueta: "Limpiar",
    accion: { tipo: "limpiar", ids: conAlgo.map((z) => z.id) },
    confirmacion: null,
  };
}
