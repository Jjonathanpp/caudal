import type { CSSProperties, ReactNode } from "react";

/** Título de la pantalla y una línea que dice cómo están las cosas. */
export function Encabezado({ titulo, resumen, derecha }: { titulo: string; resumen?: ReactNode; derecha?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-6">
      <div className="min-w-0">
        <h1 className="font-display text-titulo font-semibold tracking-[-0.02em] text-balance">{titulo}</h1>
        {resumen && <div className="mt-1.5 max-w-[68ch] text-tinta-2">{resumen}</div>}
      </div>
      {derecha && <div className="flex shrink-0 items-center gap-2">{derecha}</div>}
    </header>
  );
}

interface PanelProps {
  titulo?: string;
  descripcion?: ReactNode;
  derecha?: ReactNode;
  /** Lugar en la cascada de entrada de la pantalla. */
  orden?: number;
  className?: string;
  children: ReactNode;
}

/** Un panel de vidrio: la unidad de la pantalla. Nunca va uno adentro de otro. */
export function Panel({ titulo, descripcion, derecha, orden = 0, className = "", children }: PanelProps) {
  return (
    <section
      className={`vidrio aparece rounded-panel px-5 pt-4 pb-3 ${className}`}
      style={{ "--orden": orden } as CSSProperties}
    >
      {(titulo || derecha) && (
        <div className="mb-1 flex items-baseline justify-between gap-4">
          {titulo && <h2 className="text-subtitulo font-semibold">{titulo}</h2>}
          {derecha}
        </div>
      )}
      {descripcion && <p className="mb-2 max-w-[68ch] text-chico text-tinta-2">{descripcion}</p>}
      {children}
    </section>
  );
}

export function Lista({ children, etiqueta }: { children: ReactNode; etiqueta: string }) {
  return (
    <ul aria-label={etiqueta} className="divide-y divide-filete">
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
