// Cómo se agrupan los ajustes de Windows y qué entra en «Aplicar lo recomendado».

import type { Ajuste, Categoria, EstadoAjuste } from "./tipos";

export interface Grupo {
  categoria: Categoria;
  titulo: string;
  descripcion: string;
  ajustes: Ajuste[];
}

const GRUPOS: Omit<Grupo, "ajustes">[] = [
  { categoria: "ia", titulo: "Inteligencia artificial", descripcion: "Copilot y las funciones de IA que Windows agrega por su cuenta." },
  { categoria: "fondo", titulo: "Lo que corre de fondo", descripcion: "Programas de Windows que quedan abiertos aunque no los estés usando." },
  { categoria: "datos", titulo: "Datos y publicidad", descripcion: "Lo que Windows manda a Microsoft y los anuncios que te muestra." },
  { categoria: "avanzado", titulo: "Avanzado", descripcion: "Cambios más profundos. Ayudan poco: hacelos solo si sabés para qué." },
];

export function agruparAjustes(ajustes: Ajuste[]): Grupo[] {
  return GRUPOS.map((g) => ({ ...g, ajustes: ajustes.filter((a) => a.categoria === g.categoria) })).filter(
    (g) => g.ajustes.length > 0,
  );
}

/** Lo verde, reversible con un switch y que se puede hacer con los permisos actuales. */
export function recomendados(ajustes: Ajuste[], esAdmin: boolean): Ajuste[] {
  return ajustes.filter(
    (a) =>
      a.riesgo === "verde" &&
      a.categoria !== "avanzado" &&
      a.tipo === "registro" &&
      (a.estado === "noAplicado" || a.estado === "parcial") &&
      puedeCambiarse(a, esAdmin),
  );
}

export function puedeCambiarse(a: Ajuste, esAdmin: boolean): boolean {
  return a.estado !== "noAplica" && (esAdmin || !a.requiereAdmin);
}

export type ControlAjuste = "interruptor" | "app" | "permiso" | "noDisponible";

/**
 * Qué ve la persona en cada ajuste. Lo que necesita administrador no es un
 * interruptor gris sin explicación: es un aviso de permiso que dice por qué.
 */
export function controlDe(a: Ajuste, esAdmin: boolean): ControlAjuste {
  if (a.estado === "noAplica") return "noDisponible";
  if (a.requiereAdmin && !esAdmin) return "permiso";
  return a.tipo === "app" ? "app" : "interruptor";
}

const TEXTO_ESTADO: Record<EstadoAjuste, string> = {
  aplicado: "Aplicado",
  noAplicado: "Sin aplicar",
  parcial: "A medias",
  noAplica: "No disponible",
};

/** El estado en palabras, al lado del control: el interruptor solo no alcanza. */
export function textoEstado(estado: EstadoAjuste): string {
  return TEXTO_ESTADO[estado];
}
