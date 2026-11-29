import {
  AppWindow,
  Eraser,
  Power,
  ReceiptText,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { BotonModoAdmin } from "./ModoAdmin";

export type Pantalla = "resumen" | "apps" | "arranque" | "limpieza" | "windows";

export const PANTALLAS: { id: Pantalla; nombre: string; icono: LucideIcon }[] = [
  { id: "resumen", nombre: "Resumen", icono: ReceiptText },
  { id: "apps", nombre: "Apps abiertas", icono: AppWindow },
  { id: "arranque", nombre: "Al prender la PC", icono: Power },
  { id: "limpieza", nombre: "Limpieza", icono: Eraser },
  { id: "windows", nombre: "Ajustes", icono: SlidersHorizontal },
];

export const NOMBRE_APP = "Optimizador PC";

interface ShellProps {
  actual: Pantalla;
  esAdmin: boolean;
  alElegir: (p: Pantalla) => void;
  aviso?: ReactNode;
  children: ReactNode;
}

/** La banda lateral de la boleta con la navegación, y el área de trabajo. */
export function Shell({ actual, esAdmin, alElegir, aviso, children }: ShellProps) {
  return (
    <div className="grid h-full grid-cols-[13.5rem_1fr]">
      <nav aria-label="Secciones" className="flex flex-col bg-banda px-3 py-5 text-banda-tinta">
        <div className="flex items-center gap-2.5 px-2.5">
          <Marca />
          <span className="font-semibold tracking-[-0.01em]">{NOMBRE_APP}</span>
        </div>
        <ul className="mt-7 space-y-0.5">
          {PANTALLAS.map(({ id, nombre, icono: Icono }) => {
            const activa = id === actual;
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-current={activa ? "page" : undefined}
                  onClick={() => alElegir(id)}
                  className={`flex h-10 w-full items-center gap-3 rounded-md px-2.5 text-left transition-colors duration-150 ${
                    activa
                      ? "bg-banda-activa font-semibold text-banda-tinta"
                      : "text-banda-tinta-2 hover:bg-banda-activa/60 hover:text-banda-tinta"
                  }`}
                >
                  <Icono size={18} strokeWidth={2} aria-hidden />
                  {nombre}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-auto px-2.5 text-chico text-banda-tinta-2">
          {esAdmin ? (
            <p className="flex items-center gap-2">
              <ShieldCheck size={15} aria-hidden /> Modo administrador activo
            </p>
          ) : (
            <BotonModoAdmin enBanda />
          )}
        </div>
      </nav>
      <main className="overflow-y-auto">
        {aviso}
        <div className="mx-auto max-w-[56rem] px-9 pt-7 pb-12">{children}</div>
      </main>
    </div>
  );
}

/** Tres barras de consumo, la última resaltada: el mismo gesto que el historial. */
function Marca() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <rect x="2" y="11" width="4.5" height="9" rx="1" fill="currentColor" opacity="0.45" />
      <rect x="8.75" y="6" width="4.5" height="14" rx="1" fill="currentColor" opacity="0.45" />
      <rect x="15.5" y="2" width="4.5" height="18" rx="1" fill="currentColor" />
    </svg>
  );
}
