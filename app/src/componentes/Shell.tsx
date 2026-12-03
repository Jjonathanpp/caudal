import {
  AppWindow,
  Eraser,
  Gauge,
  Power,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BotonModoAdmin } from "./ModoAdmin";

export type Pantalla = "resumen" | "apps" | "arranque" | "limpieza" | "windows";

export const PANTALLAS: { id: Pantalla; nombre: string; icono: LucideIcon }[] = [
  { id: "resumen", nombre: "Resumen", icono: Gauge },
  { id: "apps", nombre: "Apps abiertas", icono: AppWindow },
  { id: "arranque", nombre: "Al prender la PC", icono: Power },
  { id: "limpieza", nombre: "Limpieza", icono: Eraser },
  { id: "windows", nombre: "Ajustes", icono: SlidersHorizontal },
];

export const NOMBRE_APP = "Caudal";

interface ShellProps {
  actual: Pantalla;
  esAdmin: boolean;
  alElegir: (p: Pantalla) => void;
  aviso?: ReactNode;
  children: ReactNode;
}

/** El riel de vidrio con la navegación, y el área de trabajo que flota sobre el caudal. */
export function Shell({ actual, esAdmin, alElegir, aviso, children }: ShellProps) {
  return (
    <div className="flex h-full gap-3 p-3">
      <nav aria-label="Secciones" className="vidrio-fuerte flex w-52 shrink-0 flex-col rounded-panel px-2.5 py-4">
        <div className="flex items-center gap-2.5 px-2.5">
          <Marca />
          <span className="font-semibold tracking-[-0.01em]">{NOMBRE_APP}</span>
        </div>
        <Navegacion actual={actual} alElegir={alElegir} />
        <div className="mt-auto px-2.5 text-chico text-tinta-2">
          {esAdmin ? (
            <p className="flex items-center gap-2">
              <ShieldCheck size={15} aria-hidden /> Modo administrador activo
            </p>
          ) : (
            <BotonModoAdmin enRiel />
          )}
        </div>
      </nav>
      <main className="min-w-0 flex-1 overflow-y-auto rounded-panel">
        <div className="mx-auto max-w-[64rem] px-5 pt-4 pb-10">
          {aviso}
          {children}
        </div>
      </main>
    </div>
  );
}

/** Las secciones, con un indicador que se desliza hasta la elegida. */
function Navegacion({ actual, alElegir }: { actual: Pantalla; alElegir: (p: Pantalla) => void }) {
  const lista = useRef<HTMLUListElement>(null);
  const [indicador, setIndicador] = useState<{ y: number; alto: number } | null>(null);

  useLayoutEffect(() => {
    const activo = lista.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (activo) setIndicador({ y: activo.offsetTop, alto: activo.offsetHeight });
  }, [actual]);

  return (
    <ul ref={lista} className="relative mt-7 space-y-0.5">
      {indicador && (
        <li
          aria-hidden
          className="absolute inset-x-0 top-0 rounded-full bg-accion-suave transition-transform duration-300 ease-frenar"
          style={{ transform: `translateY(${indicador.y}px)`, height: indicador.alto }}
        />
      )}
      {PANTALLAS.map(({ id, nombre, icono: Icono }) => {
        const activa = id === actual;
        return (
          <li key={id} className="relative">
            <button
              type="button"
              aria-current={activa ? "page" : undefined}
              onClick={() => alElegir(id)}
              className={`flex h-10 w-full items-center gap-3 rounded-full px-3 text-left transition-colors duration-150 ${
                activa ? "font-semibold text-accion" : "text-tinta-2 hover:bg-hundido hover:text-tinta"
              }`}
            >
              <Icono size={18} strokeWidth={2} aria-hidden />
              {nombre}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Las tres corrientes del ícono de la app (`src-tauri/icons/caudal.svg`); la del medio, en cobalto. */
function Marca() {
  const corriente = (y: number) => `M3 ${y} C 6.2 ${y - 2.6}, 8.9 ${y - 2.6}, 11 ${y} S 15.8 ${y + 2.6}, 19 ${y}`;
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden fill="none" strokeWidth="2.4" strokeLinecap="round">
      <path d={corriente(6)} className="stroke-petroleo" opacity="0.55" />
      <path d={corriente(11)} className="stroke-accion" />
      <path d={corriente(16)} className="stroke-petroleo" />
    </svg>
  );
}
