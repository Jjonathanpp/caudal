import { ShieldOff } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { aErrorApp } from "../dominio/errores";
import { Boton } from "./controles";
import { Aviso } from "./estado";

/** Vuelve a abrir la app como administrador. Windows muestra su cartel (UAC). */
export function BotonModoAdmin({ enBanda = false }: { enBanda?: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const activar = () => api.reiniciarComoAdmin().catch((e: unknown) => setError(aErrorApp(e).mensaje));

  if (enBanda) {
    return (
      <div>
        <button
          type="button"
          onClick={() => void activar()}
          className="flex items-center gap-2 text-left text-banda-tinta-2 underline-offset-4 hover:text-banda-tinta hover:underline"
        >
          <ShieldOff size={15} aria-hidden /> Activar modo administrador
        </button>
        {error && <p className="mt-1 text-banda-tinta">{error}</p>}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      {error && <span className="text-chico">{error}</span>}
      <Boton variante="accion" onClick={() => void activar()}>
        Activar modo administrador
      </Boton>
    </div>
  );
}

/** Por qué Windows pide permiso, dicho en simple. */
export function AvisoModoAdmin({ motivo }: { motivo: string }) {
  return (
    <Aviso tono="info" accion={<BotonModoAdmin />}>
      <p>{motivo}</p>
      <p className="mt-1 text-chico text-tinta-2">
        Al activarlo, la app se vuelve a abrir y Windows te pregunta si le das permiso: tocá «Sí». No se cambia nada
        hasta que vos lo elijas.
      </p>
    </Aviso>
  );
}
