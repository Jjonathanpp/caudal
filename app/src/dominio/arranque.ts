import type { App, ProgramaInicio } from "./tipos";

export function arrancaConWindows(app: App, programas: ProgramaInicio[]): ProgramaInicio | null {
  return programas.find((p) => p.habilitado && p.identidad === app.identidad) ?? null;
}
