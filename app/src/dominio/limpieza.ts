// Qué se limpia por defecto. La papelera nunca viene marcada: vaciarla no se
// puede deshacer, así que la persona la elige a propósito.

import type { Zona } from "./tipos";

export const PAPELERA = "papelera";

export function seleccionInicial(zonas: Zona[]): Set<string> {
  return new Set(zonas.filter((z) => z.id !== PAPELERA && z.medicion.bytes > 0).map((z) => z.id));
}
