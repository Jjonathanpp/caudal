import { describe, expect, it } from "vitest";
import { DESCARGA_INICIAL, porcentaje, seguirDescarga, type EventoDescarga } from "./actualizacion";

function descargar(eventos: EventoDescarga[]) {
  return eventos.reduce(seguirDescarga, DESCARGA_INICIAL);
}

describe("progreso de la descarga", () => {
  it("antes de empezar no hay porcentaje", () => {
    expect(porcentaje(DESCARGA_INICIAL)).toBeNull();
  });

  it("suma los pedazos sobre el tamaño total", () => {
    const progreso = descargar([
      { event: "Started", data: { contentLength: 200 } },
      { event: "Progress", data: { chunkLength: 50 } },
      { event: "Progress", data: { chunkLength: 50 } },
    ]);
    expect(porcentaje(progreso)).toBe(50);
  });

  it("sin tamaño total no inventa un porcentaje", () => {
    const progreso = descargar([
      { event: "Started", data: {} },
      { event: "Progress", data: { chunkLength: 50 } },
    ]);
    expect(porcentaje(progreso)).toBeNull();
  });

  it("al terminar marca el cien por ciento aunque falten bytes por contar", () => {
    const progreso = descargar([
      { event: "Started", data: { contentLength: 200 } },
      { event: "Progress", data: { chunkLength: 199 } },
      { event: "Finished" },
    ]);
    expect(porcentaje(progreso)).toBe(100);
  });

  it("redondea hacia abajo y nunca pasa del cien", () => {
    expect(porcentaje(descargar([{ event: "Started", data: { contentLength: 3 } }, { event: "Progress", data: { chunkLength: 2 } }]))).toBe(66);
    expect(porcentaje(descargar([{ event: "Started", data: { contentLength: 10 } }, { event: "Progress", data: { chunkLength: 30 } }]))).toBe(100);
  });
});
