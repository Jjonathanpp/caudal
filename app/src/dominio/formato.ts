// Cómo se muestran los números: en español rioplatense y sin decimales de más.

const UNIDADES = ["B", "KB", "MB", "GB", "TB"] as const;
const GB = 3;

export function bytes(n: number): string {
  let valor = Math.max(0, n);
  let unidad = 0;
  while (valor >= 1024 && unidad < UNIDADES.length - 1) {
    valor /= 1024;
    unidad++;
  }
  // Un decimal solo en GB chicos: «1,9 GB» ayuda, «238,0 GB» no.
  const decimales = unidad >= GB && valor < 100 ? 1 : 0;
  const texto = valor.toLocaleString("es-AR", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
  return `${texto} ${UNIDADES[unidad]}`;
}

export function porcentaje(n: number): string {
  return `${Math.round(n)} %`;
}

/** Cuánto de `total` es `usado`, de 0 a 100. */
export function proporcion(usado: number, total: number): number {
  return total > 0 ? (usado / total) * 100 : 0;
}

export type Nivel = "tranquila" | "exigida" | "al límite";

/** El veredicto de una línea sobre cómo está la PC. */
export function nivel(porcentaje: number): Nivel {
  if (porcentaje < 60) return "tranquila";
  if (porcentaje <= 85) return "exigida";
  return "al límite";
}
