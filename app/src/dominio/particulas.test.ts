import { describe, expect, it } from "vitest";
import {
  MAX_PARTICULAS,
  avanzar,
  cantidadPara,
  crearParticulas,
  opacidad,
  tocaDibujar,
  velocidadPorCpu,
  type Particula,
} from "./particulas";

const siempre = (n: number) => () => n;

describe("velocidadPorCpu: el fondo respira con la PC", () => {
  it("con la PC tranquila el caudal es lento y exigida es más vivo", () => {
    expect(velocidadPorCpu(5)).toBeLessThan(velocidadPorCpu(50));
    expect(velocidadPorCpu(50)).toBeLessThan(velocidadPorCpu(95));
  });

  it("no se sale de su rango aunque llegue un valor raro", () => {
    expect(velocidadPorCpu(-20)).toBe(velocidadPorCpu(0));
    expect(velocidadPorCpu(400)).toBe(velocidadPorCpu(100));
  });

  it("sin lectura todavía, va calmo", () => {
    expect(velocidadPorCpu(null)).toBe(velocidadPorCpu(0));
  });
});

describe("cantidadPara: pocas partículas, según el tamaño de la ventana", () => {
  it("una ventana típica lleva menos que el máximo", () => {
    const n = cantidadPara(1100, 720);
    expect(n).toBeGreaterThan(60);
    expect(n).toBeLessThan(MAX_PARTICULAS);
  });

  it("una pantalla enorme nunca pasa del máximo", () => {
    expect(cantidadPara(3840, 2160)).toBe(MAX_PARTICULAS);
  });
});

describe("crearParticulas", () => {
  it("las reparte dentro de la ventana", () => {
    const ps = crearParticulas(50, 800, 600, Math.random);
    expect(ps).toHaveLength(50);
    for (const p of ps) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(800);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(600);
    }
  });
});

describe("avanzar", () => {
  const base: Particula = { x: 400, y: 300, vida: 10, vidaMax: 100, tamano: 1 };

  it("mueve la partícula y le suma vida", () => {
    const p = avanzar(base, 800, 600, 0, 1, Math.random);
    expect(Math.hypot(p.x - base.x, p.y - base.y)).toBeGreaterThan(0);
    expect(p.vida).toBe(11);
  });

  it("más velocidad, más recorrido", () => {
    const lenta = avanzar(base, 800, 600, 0, 0.5, Math.random);
    const rapida = avanzar(base, 800, 600, 0, 2, Math.random);
    const recorrido = (p: Particula) => Math.hypot(p.x - base.x, p.y - base.y);
    expect(recorrido(rapida)).toBeGreaterThan(recorrido(lenta));
  });

  it("si se sale por un borde, entra por el opuesto", () => {
    for (const [x, y] of [[-0.1, 300], [800.1, 300], [400, -0.1], [400, 600.1]]) {
      const p = avanzar({ ...base, x, y }, 800, 600, 0, 3, Math.random);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(800);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(600);
    }
  });

  it("al terminar su vida renace en otro lugar, desde cero", () => {
    const vieja = { ...base, vida: 100 };
    const p = avanzar(vieja, 800, 600, 0, 1, siempre(0.25));
    expect(p.vida).toBe(0);
    expect(p.x).toBe(200);
    expect(p.y).toBe(150);
  });
});

describe("opacidad: aparece y se va suave", () => {
  it("es invisible al nacer y al morir, y plena a mitad de vida", () => {
    const p: Particula = { x: 0, y: 0, vida: 0, vidaMax: 100, tamano: 1 };
    expect(opacidad(p)).toBeCloseTo(0);
    expect(opacidad({ ...p, vida: 100 })).toBeCloseTo(0);
    expect(opacidad({ ...p, vida: 50 })).toBeCloseTo(1);
  });
});

describe("tocaDibujar: no más de 30 cuadros por segundo", () => {
  it("espera al menos 1/30 s entre cuadros", () => {
    expect(tocaDibujar(1000, 990, 30)).toBe(false);
    expect(tocaDibujar(1000, 960, 30)).toBe(true);
  });
});
