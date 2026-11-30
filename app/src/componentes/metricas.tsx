import type { CSSProperties, ReactNode } from "react";
import { useContador } from "../hooks";

/** Cuánto se usa de algo, en una cápsula. */
export function Capsula({ uso, etiqueta }: { uso: number; etiqueta?: string }) {
  const ancho = `${Math.min(100, Math.max(0, uso))}%`;
  const accesible = etiqueta
    ? { role: "meter", "aria-label": etiqueta, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(uso) }
    : { "aria-hidden": true };
  return (
    <div {...accesible} className="h-2 overflow-hidden rounded-full bg-pista">
      <div className="h-full rounded-full bg-petroleo transition-[width] duration-700 ease-frenar" style={{ width: ancho }} />
    </div>
  );
}

interface MetricaProps {
  titulo: string;
  /** Porcentaje de uso (0 a 100), o null mientras se lee. */
  uso: number | null;
  detalle: ReactNode;
  orden?: number;
}

/** Una tarjeta con la cifra como protagonista: el porcentaje grande y qué significa. */
export function Metrica({ titulo, uso, detalle, orden = 0 }: MetricaProps) {
  const mostrado = useContador(uso ?? 0);
  return (
    <article
      className="vidrio aparece flex min-w-0 flex-col rounded-panel px-5 pt-4 pb-5"
      style={{ "--orden": orden } as CSSProperties}
    >
      <h2 className="font-semibold">{titulo}</h2>
      <p className="mt-3 font-display text-cifra font-semibold tracking-[-0.035em]">
        {uso === null ? (
          "…"
        ) : (
          <>
            <span aria-hidden>{Math.round(mostrado)}</span>
            <span className="sr-only">{Math.round(uso)}</span>
            <span className="ml-1 text-subtitulo font-semibold tracking-normal text-tinta-2">%</span>
          </>
        )}
      </p>
      <p className="mt-1.5 truncate text-chico text-tinta-2">{detalle}</p>
      <div className="mt-auto pt-4">
        <Capsula uso={uso ?? 0} />
      </div>
    </article>
  );
}
