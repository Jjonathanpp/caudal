import type { ReactNode } from "react";

/** Título de la pantalla y una línea que dice cómo están las cosas. */
export function Encabezado({ titulo, resumen, derecha }: { titulo: string; resumen?: ReactNode; derecha?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-6">
      <div className="min-w-0">
        <h1 className="text-titulo font-semibold tracking-[-0.01em] text-balance">{titulo}</h1>
        {resumen && <p className="mt-1 text-tinta-2">{resumen}</p>}
      </div>
      {derecha && <div className="flex shrink-0 items-center gap-2">{derecha}</div>}
    </header>
  );
}

/** Un bloque de la boleta: más aire arriba del título que abajo. */
export function Seccion({ titulo, derecha, children }: { titulo: string; derecha?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-9">
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h2 className="font-semibold">{titulo}</h2>
        {derecha}
      </div>
      {children}
    </section>
  );
}

/** Concepto ····· cifra, como un renglón del detalle de consumo. */
export function Renglon({ concepto, cifra, nota }: { concepto: ReactNode; cifra: ReactNode; nota?: ReactNode }) {
  return (
    <div className="flex items-baseline py-1.5">
      <span className="max-w-[70%] shrink-0 truncate">{concepto}</span>
      <span className="guia" aria-hidden />
      <span className="font-semibold whitespace-nowrap">{cifra}</span>
      {nota !== undefined && <span className="ml-3 w-12 text-right text-tinta-2">{nota}</span>}
    </div>
  );
}

export function Lista({ children, etiqueta }: { children: ReactNode; etiqueta: string }) {
  return (
    <ul aria-label={etiqueta} className="divide-y divide-filete border-y border-filete">
      {children}
    </ul>
  );
}

interface FilaProps {
  nombre: ReactNode;
  estado?: ReactNode;
  detalle?: ReactNode;
  cifras?: ReactNode;
  control?: ReactNode;
  debajo?: ReactNode;
}

/** La misma anatomía en todas las listas: nombre y estado, explicación, cifras y un control. */
export function Fila({ nombre, estado, detalle, cifras, control, debajo }: FilaProps) {
  return (
    <li className="py-3">
      <div className="flex items-center gap-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-semibold">{nombre}</span>
            {estado}
          </div>
          {detalle && <p className="mt-0.5 max-w-[68ch] text-chico text-tinta-2">{detalle}</p>}
        </div>
        {cifras && <div className="flex shrink-0 items-baseline gap-5 text-right">{cifras}</div>}
        {control && <div className="flex shrink-0 justify-end">{control}</div>}
      </div>
      {debajo && <div className="mt-3">{debajo}</div>}
    </li>
  );
}

/** Una cifra de columna, alineada a la derecha con su unidad. */
export function Cifra({ valor, etiqueta, ancho = "w-20" }: { valor: string; etiqueta: string; ancho?: string }) {
  return (
    <span className={`${ancho} font-semibold whitespace-nowrap`}>
      <span className="sr-only">{etiqueta}: </span>
      {valor}
    </span>
  );
}
