import { describe, expect, it } from "vitest";
import { arrancaConWindows } from "./arranque";
import type { App, ProgramaInicio } from "./tipos";

const telefono = { identidad: "microsoft.yourphone_8wekyb3d8bbwe" } as App;

function inicio(id: string, identidad: string | null, habilitado = true) {
  return { id, identidad, habilitado } as ProgramaInicio;
}

describe("arrancaConWindows", () => {
  it("encuentra el programa de inicio activo con la misma identidad que la app", () => {
    const tarea = inicio("ta|Microsoft.YourPhone_8wekyb3d8bbwe\\Inicio", "microsoft.yourphone_8wekyb3d8bbwe");
    expect(arrancaConWindows(telefono, [inicio("ru|Discord", "discord.exe"), tarea])).toBe(tarea);
  });

  it("un programa de inicio ya desactivado no cuenta", () => {
    const apagada = inicio("ta|x", "microsoft.yourphone_8wekyb3d8bbwe", false);
    expect(arrancaConWindows(telefono, [apagada])).toBeNull();
  });

  it("un acceso directo sin identidad no coincide con ninguna app", () => {
    expect(arrancaConWindows(telefono, [inicio("cu|Notas.lnk", null)])).toBeNull();
  });
});
