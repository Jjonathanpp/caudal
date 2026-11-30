/** Sale rápido y frena al final (curva exponencial). */
function frenar(t: number): number {
  return t >= 1 ? 1 : 1 - 2 ** (-10 * t);
}

/** Dónde está una cifra que va de `desde` a `hasta` después de `transcurrido` ms. */
export function valorEnElTiempo(desde: number, hasta: number, transcurrido: number, duracion: number): number {
  if (duracion <= 0) return hasta;
  const t = Math.min(1, Math.max(0, transcurrido / duracion));
  return desde + (hasta - desde) * frenar(t);
}
