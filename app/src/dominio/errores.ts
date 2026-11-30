// Los errores del núcleo llegan como `{ codigo, mensaje }` (ver nucleo/src/error.rs).

export type CodigoError =
  | "protegido"
  | "requiereAdmin"
  | "noEncontrado"
  | "noSoportado"
  | "noSeAplico"
  | "sistema"
  | "io"
  | "desconocido";

export interface ErrorApp {
  codigo: CodigoError;
  mensaje: string;
}

const GENERICO: ErrorApp = {
  codigo: "desconocido",
  mensaje: "Algo salió mal. Probá de nuevo en un momento.",
};

/** Convierte cualquier cosa que rechace una llamada en un error mostrable. */
export function aErrorApp(e: unknown): ErrorApp {
  if (typeof e === "object" && e !== null && "codigo" in e && "mensaje" in e) {
    const { codigo, mensaje } = e as { codigo: unknown; mensaje: unknown };
    if (typeof codigo === "string" && typeof mensaje === "string") {
      return { codigo: codigo as CodigoError, mensaje };
    }
  }
  return GENERICO;
}
