import { Download, RotateCw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { actualizador } from "../api";
import {
  DESCARGA_INICIAL,
  porcentaje,
  seguirDescarga,
  type Actualizacion,
  type EstadoActualizacion,
} from "../dominio/actualizacion";

export function AvisoActualizacion() {
  const [version, setVersion] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoActualizacion>({ tipo: "buscando" });

  useEffect(() => {
    void actualizador.versionActual().then(setVersion);
    actualizador
      .buscar()
      .then((nueva) => setEstado(nueva ? { tipo: "disponible", actualizacion: nueva } : { tipo: "alDia" }))
      .catch(() => setEstado({ tipo: "noSePudoBuscar" }));
  }, []);

  async function instalar(actualizacion: Actualizacion) {
    let descarga = DESCARGA_INICIAL;
    setEstado({ tipo: "descargando", version: actualizacion.version, porcentaje: null });
    try {
      await actualizacion.instalar((evento) => {
        descarga = seguirDescarga(descarga, evento);
        setEstado({ tipo: "descargando", version: actualizacion.version, porcentaje: porcentaje(descarga) });
      });
    } catch {
      setEstado({ tipo: "fallo", actualizacion });
    }
  }

  return (
    <div className="mb-3 space-y-1">
      {version && <p>Versión {version}</p>}
      <Detalle estado={estado} instalar={(a) => void instalar(a)} />
    </div>
  );
}

interface DetalleProps {
  estado: EstadoActualizacion;
  instalar: (actualizacion: Actualizacion) => void;
}

function Detalle({ estado, instalar }: DetalleProps) {
  switch (estado.tipo) {
    case "buscando":
    case "alDia":
    case "noSePudoBuscar":
      return null;
    case "disponible":
      return (
        <div>
          <BotonRiel destacado icono={<Download size={15} aria-hidden />} onClick={() => instalar(estado.actualizacion)}>
            Actualizar a {estado.actualizacion.version}
          </BotonRiel>
          <p>Se cierra y vuelve a abrir sola.</p>
        </div>
      );
    case "descargando":
      return (
        <p className="text-tinta" role="status">
          {estado.porcentaje === 100
            ? `Instalando ${estado.version}…`
            : `Descargando ${estado.version}${estado.porcentaje === null ? "…" : ` (${estado.porcentaje} %)`}`}
        </p>
      );
    case "fallo":
      return (
        <div>
          <p className="text-tinta">No se pudo actualizar. Revisá la conexión.</p>
          <BotonRiel icono={<RotateCw size={15} aria-hidden />} onClick={() => instalar(estado.actualizacion)}>
            Probar de nuevo
          </BotonRiel>
        </div>
      );
  }
}

interface BotonRielProps {
  destacado?: boolean;
  icono: ReactNode;
  onClick: () => void;
  children: ReactNode;
}

function BotonRiel({ destacado = false, icono, onClick, children }: BotonRielProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 text-left underline-offset-4 hover:text-accion hover:underline ${destacado ? "font-semibold text-accion" : "text-tinta-2"}`}
    >
      {icono} {children}
    </button>
  );
}
