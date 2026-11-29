import { describe, expect, it } from "vitest";
import { bytes, nivel, porcentaje, proporcion } from "./formato";

const MB = 1024 ** 2;
const GB = 1024 ** 3;

describe("bytes", () => {
  it("muestra bytes, KB y MB sin decimales", () => {
    expect(bytes(0)).toBe("0 B");
    expect(bytes(512)).toBe("512 B");
    expect(bytes(300 * 1024)).toBe("300 KB");
    expect(bytes(820 * MB)).toBe("820 MB");
  });

  it("muestra GB con un decimal y coma", () => {
    expect(bytes(1.9 * GB)).toBe("1,9 GB");
    expect(bytes(12 * GB)).toBe("12,0 GB");
  });

  it("de 100 GB para arriba no muestra decimales", () => {
    expect(bytes(238 * GB)).toBe("238 GB");
  });
});

describe("porcentaje", () => {
  it("redondea y separa el símbolo", () => {
    expect(porcentaje(23.4)).toBe("23 %");
    expect(porcentaje(99.6)).toBe("100 %");
  });
});

describe("proporcion", () => {
  it("calcula el porcentaje usado", () => {
    expect(proporcion(6, 8)).toBe(75);
  });

  it("no divide por cero", () => {
    expect(proporcion(5, 0)).toBe(0);
  });
});

describe("nivel", () => {
  it("dice tranquila por debajo de 60, exigida hasta 85 y al límite arriba", () => {
    expect(nivel(59)).toBe("tranquila");
    expect(nivel(60)).toBe("exigida");
    expect(nivel(85)).toBe("exigida");
    expect(nivel(86)).toBe("al límite");
  });
});
