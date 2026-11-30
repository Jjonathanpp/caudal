import { describe, expect, it } from "vitest";
import { agruparAjustes, controlDe, puedeCambiarse, recomendados, textoEstado } from "./ajustes";
import type { Ajuste } from "./tipos";

const ajuste = (cambios: Partial<Ajuste>): Ajuste => ({
  id: "x",
  nombre: "X",
  explicacion: "",
  nota: null,
  categoria: "datos",
  riesgo: "verde",
  mejora: "Privacidad",
  tipo: "registro",
  requiereAdmin: false,
  estado: "noAplicado",
  ...cambios,
});

describe("agruparAjustes", () => {
  it("agrupa en orden fijo y omite las categorías vacías", () => {
    const grupos = agruparAjustes([
      ajuste({ id: "a", categoria: "datos" }),
      ajuste({ id: "b", categoria: "ia" }),
      ajuste({ id: "c", categoria: "datos" }),
    ]);
    expect(grupos.map((g) => g.categoria)).toEqual(["ia", "datos"]);
    expect(grupos[1].ajustes.map((a) => a.id)).toEqual(["a", "c"]);
    expect(grupos[0].titulo).not.toBe("");
  });
});

describe("puedeCambiarse", () => {
  it("lo que necesita administrador solo se cambia en modo administrador", () => {
    expect(puedeCambiarse(ajuste({ requiereAdmin: true }), false)).toBe(false);
    expect(puedeCambiarse(ajuste({ requiereAdmin: true }), true)).toBe(true);
    expect(puedeCambiarse(ajuste({}), false)).toBe(true);
  });

  it("lo que no aplica en esta PC no se cambia", () => {
    expect(puedeCambiarse(ajuste({ estado: "noAplica" }), true)).toBe(false);
  });
});

describe("recomendados", () => {
  it("incluye lo verde de registro que falta aplicar y se puede cambiar", () => {
    const lista = [
      ajuste({ id: "si" }),
      ajuste({ id: "parcial", estado: "parcial" }),
      ajuste({ id: "ya", estado: "aplicado" }),
      ajuste({ id: "amarillo", riesgo: "amarillo" }),
      ajuste({ id: "avanzado", categoria: "avanzado" }),
      ajuste({ id: "app", tipo: "app" }),
      ajuste({ id: "admin", requiereAdmin: true }),
    ];
    expect(recomendados(lista, false).map((a) => a.id)).toEqual(["si", "parcial"]);
    expect(recomendados(lista, true).map((a) => a.id)).toEqual(["si", "parcial", "admin"]);
  });
});

describe("controlDe: qué ve la persona en cada ajuste", () => {
  it("si necesita administrador y no lo es, ve un aviso de permiso en vez de un interruptor gris", () => {
    expect(controlDe(ajuste({ requiereAdmin: true }), false)).toBe("permiso");
    expect(controlDe(ajuste({ requiereAdmin: true, estado: "aplicado" }), false)).toBe("permiso");
  });

  it("con permiso, un ajuste de registro es un interruptor y una app se desinstala", () => {
    expect(controlDe(ajuste({ requiereAdmin: true }), true)).toBe("interruptor");
    expect(controlDe(ajuste({}), false)).toBe("interruptor");
    expect(controlDe(ajuste({ tipo: "app" }), false)).toBe("app");
  });

  it("lo que no existe en esta PC no se ofrece", () => {
    expect(controlDe(ajuste({ estado: "noAplica" }), true)).toBe("noDisponible");
  });
});

describe("textoEstado: el estado dicho en palabras, al lado del control", () => {
  it("dice si está aplicado, sin aplicar o a medias", () => {
    expect(textoEstado("aplicado")).toBe("Aplicado");
    expect(textoEstado("noAplicado")).toBe("Sin aplicar");
    expect(textoEstado("parcial")).toBe("A medias");
    expect(textoEstado("noAplica")).toBe("No disponible");
  });
});
