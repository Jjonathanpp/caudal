import { describe, expect, it } from "vitest";
import { valorEnElTiempo } from "./animacion";

describe("valorEnElTiempo: el contador de las cifras", () => {
  it("arranca en el valor de partida y termina exacto en el destino", () => {
    expect(valorEnElTiempo(0, 76, 0, 800)).toBe(0);
    expect(valorEnElTiempo(0, 76, 800, 800)).toBe(76);
    expect(valorEnElTiempo(0, 76, 5000, 800)).toBe(76);
  });

  it("frena al final: a mitad de tiempo ya recorrió casi todo", () => {
    const mitad = valorEnElTiempo(0, 100, 400, 800);
    expect(mitad).toBeGreaterThan(90);
    expect(mitad).toBeLessThan(100);
  });

  it("también baja", () => {
    expect(valorEnElTiempo(80, 20, 800, 800)).toBe(20);
    expect(valorEnElTiempo(80, 20, 400, 800)).toBeLessThan(30);
  });

  it("sin duración, salta al destino", () => {
    expect(valorEnElTiempo(0, 50, 0, 0)).toBe(50);
  });
});
