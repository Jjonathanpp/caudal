import { describe, expect, it } from "vitest";
import { seleccionInicial } from "./limpieza";
import type { Zona } from "./tipos";

const zona = (id: string, bytes: number): Zona => ({ id, nombre: id, descripcion: "", medicion: { bytes, archivos: 1 } });

describe("seleccionInicial", () => {
  it("marca los temporales con algo y deja la papelera sin marcar", () => {
    const elegidas = seleccionInicial([zona("temp-usuario", 10), zona("temp-windows", 0), zona("papelera", 99)]);
    expect([...elegidas]).toEqual(["temp-usuario"]);
  });
});
