import type { ButtonHTMLAttributes } from "react";

type Variante = "accion" | "secundario";

const VARIANTES: Record<Variante, string> = {
  accion:
    "bg-accion text-accion-tinta hover:bg-accion-hover disabled:bg-filete disabled:text-tinta-2",
  secundario:
    "border border-filete bg-superficie text-accion hover:border-accion disabled:text-tinta-2 disabled:hover:border-filete",
};

/** Botón estándar. El cobalto marca lo que se puede tocar; deshabilitado lo pierde. */
export function Boton({
  variante = "secundario",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type={type}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3.5 font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed ${VARIANTES[variante]} ${className}`}
      {...props}
    />
  );
}

interface InterruptorProps {
  activo: boolean;
  etiqueta: string;
  deshabilitado?: boolean;
  alCambiar: (activo: boolean) => void;
}

/** Switch de encendido/apagado, como el de la Configuración de Windows. */
export function Interruptor({ activo, etiqueta, deshabilitado, alCambiar }: InterruptorProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      disabled={deshabilitado}
      onClick={() => alCambiar(!activo)}
      className={`relative h-6 w-11 shrink-0 rounded-full border-2 transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
        activo ? "border-accion bg-accion" : "border-puntos bg-papel"
      }`}
    >
      <span
        className={`absolute top-1/2 left-0.5 size-3.5 -translate-y-1/2 rounded-full transition-transform duration-200 ease-out ${
          activo ? "translate-x-5 bg-accion-tinta" : "bg-tinta-2"
        }`}
      />
    </button>
  );
}
