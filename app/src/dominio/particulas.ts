// El fondo: un caudal de partículas que fluye más calmo o más vivo según el
// procesador. Todo lo que se decide acá es puro; el canvas solo dibuja.
// Tiene que ser liviano: pocas partículas y pocos cuadros por segundo.

export interface Particula {
  x: number;
  y: number;
  vida: number;
  vidaMax: number;
  tamano: number;
}

export const MAX_PARTICULAS = 220;
const AREA_POR_PARTICULA = 5000;
const VELOCIDAD_CALMA = 0.35;
const VELOCIDAD_VIVA = 1.6;
const PASO = 1.5;

/** Una partícula cada ~5000 px², sin pasar del máximo. */
export function cantidadPara(ancho: number, alto: number): number {
  return Math.min(MAX_PARTICULAS, Math.round((ancho * alto) / AREA_POR_PARTICULA));
}

/** El fondo respira con la PC: con el procesador tranquilo, el caudal es lento. */
export function velocidadPorCpu(cpu: number | null): number {
  const uso = Math.min(100, Math.max(0, cpu ?? 0));
  return VELOCIDAD_CALMA + ((VELOCIDAD_VIVA - VELOCIDAD_CALMA) * uso) / 100;
}

function nacer(ancho: number, alto: number, azar: () => number): Particula {
  return { x: azar() * ancho, y: azar() * alto, vida: 0, vidaMax: 90 + azar() * 60, tamano: 0.6 + azar() * 1.2 };
}

/** Repartidas por la ventana, cada una en otro momento de su vida. */
export function crearParticulas(cantidad: number, ancho: number, alto: number, azar: () => number): Particula[] {
  return Array.from({ length: cantidad }, () => {
    const p = nacer(ancho, alto, azar);
    return { ...p, vida: azar() * p.vidaMax };
  });
}

/** Dirección del caudal en un punto: un campo suave que cambia despacio con el tiempo. */
function direccion(x: number, y: number, t: number): number {
  return (Math.sin(x * 0.0045 + t) + Math.cos(y * 0.0052 - t * 0.8)) * Math.PI * 0.75;
}

function envolver(valor: number, maximo: number): number {
  if (valor < 0) return valor + maximo;
  if (valor > maximo) return valor - maximo;
  return valor;
}

/** Un paso: sigue al caudal, cruza los bordes y, al terminar su vida, renace en otro lugar. */
export function avanzar(
  p: Particula,
  ancho: number,
  alto: number,
  t: number,
  velocidad: number,
  azar: () => number,
): Particula {
  if (p.vida >= p.vidaMax) return nacer(ancho, alto, azar);
  const angulo = direccion(p.x, p.y, t);
  return {
    ...p,
    x: envolver(p.x + Math.cos(angulo) * velocidad * PASO, ancho),
    y: envolver(p.y + Math.sin(angulo) * velocidad * PASO, alto),
    vida: p.vida + 1,
  };
}

/** Aparece y se va suave: invisible al nacer y al morir. */
export function opacidad(p: Particula): number {
  return Math.max(0, Math.sin((p.vida / p.vidaMax) * Math.PI));
}

/** Limita los cuadros por segundo: el fondo no necesita más de 30. */
export function tocaDibujar(ahora: number, ultimo: number, cuadrosPorSegundo: number): boolean {
  return ahora - ultimo >= 1000 / cuadrosPorSegundo;
}
