export type EventoDescarga =
  | { event: "Started"; data: { contentLength?: number } }
  | { event: "Progress"; data: { chunkLength: number } }
  | { event: "Finished" };

export interface Descarga {
  total: number | null;
  bajado: number;
  terminada: boolean;
}

export const DESCARGA_INICIAL: Descarga = { total: null, bajado: 0, terminada: false };

export function seguirDescarga(descarga: Descarga, evento: EventoDescarga): Descarga {
  switch (evento.event) {
    case "Started":
      return { ...descarga, total: evento.data.contentLength ?? null };
    case "Progress":
      return { ...descarga, bajado: descarga.bajado + evento.data.chunkLength };
    case "Finished":
      return { ...descarga, terminada: true };
  }
}

export function porcentaje({ total, bajado, terminada }: Descarga): number | null {
  if (terminada) return 100;
  if (!total) return null;
  return Math.min(100, Math.floor((bajado / total) * 100));
}

export interface Actualizacion {
  version: string;
  instalar: (alProgresar: (evento: EventoDescarga) => void) => Promise<void>;
}

export type EstadoActualizacion =
  | { tipo: "buscando" }
  | { tipo: "alDia" }
  | { tipo: "noSePudoBuscar" }
  | { tipo: "disponible"; actualizacion: Actualizacion }
  | { tipo: "descargando"; version: string; porcentaje: number | null }
  | { tipo: "fallo"; actualizacion: Actualizacion };
