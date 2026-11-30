import type { ButtonHTMLAttributes } from "react";

type Variante = "accion" | "secundario";

const VARIANTES: Record<Variante, string> = {
  accion:
    "bg-accion text-accion-tinta shadow-[0_6px_14px_-8px_var(--accion)] hover:bg-accion-hover disabled:bg-pista disabled:text-tinta-2 disabled:shadow-none",
  secundario:
    "border border-borde bg-vidrio-fuerte text-accion hover:border-accion disabled:text-tinta-2 disabled:hover:border-borde",
};

/** Botón en píldora. El cobalto marca lo que se puede tocar; deshabilitado lo pierde. */
export function Boton({
  variante = "secundario",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type={type}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed ${VARIANTES[variante]} ${className}`}
      {...props}
    />
  );
}

interface SelectorProps<T extends string> {
  etiqueta: string;
  opciones: { valor: T; texto: string }[];
  valor: T;
  alCambiar: (valor: T) => void;
}

/** Elegir una opción entre pocas, en una píldora. */
export function SelectorPildora<T extends string>({ etiqueta, opciones, valor, alCambiar }: SelectorProps<T>) {
  return (
    <div role="group" aria-label={etiqueta} className="flex rounded-full bg-hundido p-1">
      {opciones.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={valor === o.valor}
          onClick={() => alCambiar(o.valor)}
          className={`h-8 rounded-full px-3.5 text-chico font-semibold transition-colors duration-150 ${
            valor === o.valor ? "bg-accion text-accion-tinta" : "text-tinta-2 hover:text-tinta"
          }`}
        >
          {o.texto}
        </button>
      ))}
    </div>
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
        activo ? "border-accion bg-accion" : "border-tinta-2/50 bg-hundido"
      }`}
    >
      <span
        className={`absolute top-1/2 left-0.5 size-3.5 -translate-y-1/2 rounded-full transition-transform duration-200 ease-frenar ${
          activo ? "translate-x-5 bg-accion-tinta" : "bg-tinta-2"
        }`}
      />
    </button>
  );
}
