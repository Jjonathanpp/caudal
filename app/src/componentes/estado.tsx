import { CircleAlert, CircleCheck, CircleHelp, Info, Lock, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Semaforo } from "../dominio/tipos";

type Contexto = "app" | "inicio" | "ajuste";

const TEXTO: Record<Contexto, Record<Semaforo, string>> = {
  app: { verde: "Se puede cerrar", amarillo: "Depende de vos", rojo: "Es de Windows" },
  inicio: { verde: "Se puede desactivar", amarillo: "Depende de vos", rojo: "Es de Windows" },
  ajuste: { verde: "Recomendado", amarillo: "Con cuidado", rojo: "No recomendado" },
};

const ICONO: Record<Semaforo, LucideIcon> = { verde: CircleCheck, amarillo: CircleHelp, rojo: Lock };

const COLOR: Record<Semaforo, string> = {
  verde: "bg-verde-suave text-verde",
  amarillo: "bg-ambar-suave text-ambar",
  rojo: "bg-rojo-suave text-rojo",
};

/** El semáforo nunca depende solo del color: siempre lleva ícono y texto. */
export function Semaforo({ valor, contexto }: { valor: Semaforo; contexto: Contexto }) {
  const Icono = ICONO[valor];
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-chico font-semibold whitespace-nowrap ${COLOR[valor]}`}
    >
      <Icono size={14} strokeWidth={2.25} aria-hidden />
      {TEXTO[contexto][valor]}
    </span>
  );
}

type Tono = "info" | "exito" | "error";

const TONO: Record<Tono, { fondo: string; icono: LucideIcon; color: string }> = {
  info: { fondo: "bg-superficie border border-filete", icono: Info, color: "text-tinta-2" },
  exito: { fondo: "bg-verde-suave", icono: CircleCheck, color: "text-verde" },
  error: { fondo: "bg-rojo-suave", icono: CircleAlert, color: "text-rojo" },
};

/** Mensaje en línea (nunca un modal): qué pasó y, si hace falta, qué hacer. */
export function Aviso({ tono, children, accion }: { tono: Tono; children: ReactNode; accion?: ReactNode }) {
  const { fondo, icono: Icono, color } = TONO[tono];
  return (
    <div
      role={tono === "error" ? "alert" : "status"}
      className={`flex items-center gap-3 rounded-lg px-4 py-3 ${fondo}`}
    >
      <Icono size={18} className={`shrink-0 ${color}`} aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
      {accion}
    </div>
  );
}

export function Vacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="border-y border-filete py-10 text-center">
      <p className="font-semibold">{titulo}</p>
      {children && <p className="mx-auto mt-1 max-w-[52ch] text-tinta-2">{children}</p>}
    </div>
  );
}

export function Cargando({ texto = "Leyendo tu PC…" }: { texto?: string }) {
  return (
    <p className="py-10 text-center text-tinta-2" role="status">
      {texto}
    </p>
  );
}
