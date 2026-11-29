import { describe, expect, it } from "vitest";
import { aErrorApp } from "./errores";

describe("aErrorApp", () => {
  it("respeta el error que manda el núcleo", () => {
    expect(aErrorApp({ codigo: "requiereAdmin", mensaje: "Necesita admin." })).toEqual({
      codigo: "requiereAdmin",
      mensaje: "Necesita admin.",
    });
  });

  it("cualquier otra cosa es un error genérico, sin detalles técnicos", () => {
    for (const raro of [new Error("ENOENT"), "boom", null, { codigo: 3 }]) {
      expect(aErrorApp(raro).codigo).toBe("desconocido");
    }
  });
});
