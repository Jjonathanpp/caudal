import { porcentaje } from "../dominio/formato";
import { LECTURAS_HISTORIAL } from "../hooks";

/**
 * El gesto de la boleta: las barras de «consumo de los últimos meses», acá
 * el uso de CPU del último minuto. La barra de ahora va en tinta plena y con su valor.
 */
export function HistorialCpu({ lecturas }: { lecturas: number[] }) {
  const vacias = Array<null>(Math.max(0, LECTURAS_HISTORIAL - lecturas.length)).fill(null);
  const barras: (number | null)[] = [...vacias, ...lecturas];
  const actual = lecturas.at(-1);
  const descripcion =
    actual === undefined
      ? "Uso de CPU: todavía sin lecturas."
      : `Uso de CPU en el último minuto: entre ${porcentaje(Math.min(...lecturas))} y ${porcentaje(Math.max(...lecturas))}; ahora ${porcentaje(actual)}.`;

  return (
    <figure className="m-0">
      <figcaption className="flex items-baseline justify-between">
        <span className="font-semibold">Uso del procesador</span>
        <span className="text-chico text-tinta-2">último minuto</span>
      </figcaption>
      <div role="img" aria-label={descripcion} className="mt-2 flex h-32 items-end gap-[3px] border-b border-puntos pt-6">
        {barras.map((valor, i) => {
          const esActual = i === barras.length - 1 && valor !== null;
          return (
            <div
              key={i}
              className={`relative flex-1 rounded-t-[2px] ${
                esActual ? "bg-barra-actual transition-[height] duration-500 ease-out" : "bg-barra"
              }`}
              style={{ height: valor === null ? "1px" : `${Math.max(3, valor)}%` }}
            >
              {esActual && (
                <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-chico font-semibold whitespace-nowrap">
                  {porcentaje(valor)}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-chico text-tinta-2">
        <span>hace 1 min</span>
        <span>ahora</span>
      </div>
    </figure>
  );
}
