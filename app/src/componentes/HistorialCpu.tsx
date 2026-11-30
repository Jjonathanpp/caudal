import { useState } from "react";
import { porcentaje } from "../dominio/formato";
import { LECTURAS_HISTORIAL } from "../hooks";

const SEGUNDOS_POR_LECTURA = 2;

/**
 * El uso del procesador en el último minuto, en barras cápsula que llenan su
 * panel. La de ahora va en tinta plena con su valor; al pasar el mouse por
 * otra, se lee la suya.
 */
export function HistorialCpu({ lecturas }: { lecturas: number[] }) {
  const [apuntada, setApuntada] = useState<number | null>(null);
  const vacias = Array<null>(Math.max(0, LECTURAS_HISTORIAL - lecturas.length)).fill(null);
  const barras: (number | null)[] = [...vacias, ...lecturas];
  const ultima = barras.length - 1;
  const actual = lecturas.at(-1);
  const descripcion =
    actual === undefined
      ? "Uso del procesador: todavía sin lecturas."
      : `Uso del procesador en el último minuto: entre ${porcentaje(Math.min(...lecturas))} y ${porcentaje(Math.max(...lecturas))}; ahora ${porcentaje(actual)}.`;
  const resaltada = apuntada !== null && barras[apuntada] !== null ? apuntada : ultima;

  return (
    <figure className="m-0 flex min-h-44 flex-1 flex-col">
      <div
        role="img"
        aria-label={descripcion}
        className="flex flex-1 items-end gap-[3px] pt-9"
        onPointerLeave={() => setApuntada(null)}
      >
        {barras.map((valor, i) => (
          <div
            key={i}
            onPointerEnter={() => setApuntada(i)}
            className={`relative flex-1 rounded-full transition-[height,background-color] duration-500 ease-frenar ${
              i === resaltada && valor !== null ? "bg-barra-actual" : "bg-barra"
            }`}
            style={{ height: valor === null ? "6px" : `max(6px, ${valor}%)` }}
          >
            {i === resaltada && valor !== null && (
              <span className="absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 text-center text-chico leading-tight font-semibold whitespace-nowrap">
                {porcentaje(valor)}
                {i !== ultima && (
                  <span className="block font-normal text-tinta-2">hace {(ultima - i) * SEGUNDOS_POR_LECTURA} s</span>
                )}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-chico text-tinta-2" aria-hidden>
        <span>hace 1 min</span>
        <span>ahora</span>
      </div>
    </figure>
  );
}
