import { describe, expect, it } from "vitest";
import { LIMPIEZA_MINIMA, RAM_MINIMA, sugerencias, type Datos } from "./sugerencias";
import type { App, ProgramaInicio, Zona } from "./tipos";

const app = (cambios: Partial<App>): App => ({
  id: "spotify.exe",
  nombre: "Spotify",
  exe: "Spotify.exe",
  ruta: null,
  categoria: "multimedia",
  explicacion: "",
  siSeCierra: null,
  semaforo: "verde",
  procesos: 3,
  cpu: 1,
  ram: RAM_MINIMA,
  identidad: "spotify.exe",
  ...cambios,
});

const programa = (cambios: Partial<ProgramaInicio>): ProgramaInicio => ({
  id: "ru|Spotify",
  nombre: "Spotify",
  comando: "Spotify.exe",
  origen: "registroUsuario",
  habilitado: true,
  requiereAdmin: false,
  categoria: "multimedia",
  explicacion: "",
  semaforo: "verde",
  identidad: "spotify.exe",
  ...cambios,
});

const zona = (id: string, bytes: number): Zona => ({
  id,
  nombre: id,
  descripcion: "",
  medicion: { bytes, archivos: 1 },
});

const sinNada: Datos = { apps: [], arranque: [], zonas: [] };

describe("sugerencias", () => {
  it("sin datos no sugiere nada", () => {
    expect(sugerencias(sinNada)).toEqual([]);
  });

  it("sugiere cerrar la app verde que más RAM usa", () => {
    const [s] = sugerencias({
      ...sinNada,
      apps: [app({ id: "chrome.exe", nombre: "Google Chrome", ram: 2 * RAM_MINIMA }), app({})],
    });
    expect(s.accion).toEqual({ tipo: "cerrarApp", id: "chrome.exe" });
    expect(s.titulo).toContain("Google Chrome");
  });

  it("cerrar una app pide confirmación; desactivar y limpiar temporales no", () => {
    const [cerrar, inicio, limpiar] = sugerencias({
      apps: [app({ nombre: "Google Chrome" })],
      arranque: [programa({})],
      zonas: [zona("temp-usuario", LIMPIEZA_MINIMA)],
    });
    expect(cerrar.confirmacion).toContain("Google Chrome");
    expect(inicio.confirmacion).toBeNull();
    expect(limpiar.confirmacion).toBeNull();
  });

  it("no sugiere cerrar apps amarillas o rojas, ni las que usan poco", () => {
    const apps = [
      app({ semaforo: "rojo", ram: 9 * RAM_MINIMA }),
      app({ semaforo: "amarillo", ram: 9 * RAM_MINIMA }),
      app({ ram: RAM_MINIMA - 1 }),
    ];
    expect(sugerencias({ ...sinNada, apps })).toEqual([]);
  });

  it("sugiere desactivar un programa de inicio verde y habilitado del usuario", () => {
    const arranque = [
      programa({ id: "re|Adobe", requiereAdmin: true }),
      programa({ id: "ru|Steam", habilitado: false }),
      programa({ id: "ru|OneDrive", semaforo: "amarillo" }),
      programa({ id: "ru|Discord", nombre: "Discord" }),
    ];
    const [s] = sugerencias({ ...sinNada, arranque });
    expect(s.accion).toEqual({ tipo: "desactivarInicio", id: "ru|Discord" });
  });

  it("sugiere limpiar los temporales con algo cuando juntos superan el mínimo", () => {
    const zonas = [zona("temp-usuario", LIMPIEZA_MINIMA / 2), zona("temp-windows", LIMPIEZA_MINIMA / 2), zona("otra", 0)];
    const [s] = sugerencias({ ...sinNada, zonas });
    expect(s.accion).toEqual({ tipo: "limpiar", ids: ["temp-usuario", "temp-windows"] });
  });

  it("nunca sugiere vaciar la papelera: lo que hay ahí puede querer recuperarse", () => {
    const zonas = [zona("papelera", 50 * LIMPIEZA_MINIMA), zona("temp-usuario", LIMPIEZA_MINIMA)];
    const [s] = sugerencias({ ...sinNada, zonas });
    expect(s.accion).toEqual({ tipo: "limpiar", ids: ["temp-usuario"] });
    expect(sugerencias({ ...sinNada, zonas: [zona("papelera", 50 * LIMPIEZA_MINIMA)] })).toEqual([]);
  });

  it("no sugiere limpiar si hay poco", () => {
    expect(sugerencias({ ...sinNada, zonas: [zona("temp-usuario", LIMPIEZA_MINIMA - 1)] })).toEqual([]);
  });

  it("con todo para hacer, da las tres en orden: cerrar, inicio, limpiar", () => {
    const tipos = sugerencias({
      apps: [app({})],
      arranque: [programa({})],
      zonas: [zona("temp-usuario", LIMPIEZA_MINIMA)],
    }).map((s) => s.accion.tipo);
    expect(tipos).toEqual(["cerrarApp", "desactivarInicio", "limpiar"]);
  });
});
