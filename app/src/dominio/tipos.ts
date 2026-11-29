// Espejo de lo que serializa el núcleo en Rust (crate `nucleo`).
// Si cambia un struct allá, cambia acá.

export type Semaforo = "verde" | "amarillo" | "rojo";

export interface EstadoSistema {
  /** Porcentaje de CPU usado (0 a 100). */
  cpu: number;
  ramUsada: number;
  ramTotal: number;
  discoUsado: number;
  discoTotal: number;
}

export interface App {
  id: string;
  nombre: string;
  exe: string;
  ruta: string | null;
  categoria: string;
  explicacion: string;
  semaforo: Semaforo;
  procesos: number;
  cpu: number;
  ram: number;
}

export type Cierre = "amable" | "forzado";

export type Origen =
  | "registroUsuario"
  | "registroEquipo"
  | "registroEquipo32"
  | "carpetaUsuario"
  | "carpetaEquipo";

export interface ProgramaInicio {
  id: string;
  nombre: string;
  comando: string;
  origen: Origen;
  habilitado: boolean;
  requiereAdmin: boolean;
  categoria: string;
  explicacion: string;
  semaforo: Semaforo;
}

export interface Medicion {
  bytes: number;
  archivos: number;
}

export interface Zona {
  id: string;
  nombre: string;
  descripcion: string;
  medicion: Medicion;
}

export interface ResultadoLimpieza {
  bytesLiberados: number;
  archivosBorrados: number;
  archivosOmitidos: number;
}
