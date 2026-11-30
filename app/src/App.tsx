import { Info } from "lucide-react";
import { useState } from "react";
import { api, esDemo } from "./api";
import { FondoParticulas } from "./componentes/FondoParticulas";
import { PANTALLAS, Shell, type Pantalla } from "./componentes/Shell";
import { useCarga, useEstadoSistema } from "./hooks";
import { AjustesWindows } from "./pantallas/AjustesWindows";
import { Apps } from "./pantallas/Apps";
import { Arranque } from "./pantallas/Arranque";
import { Limpieza } from "./pantallas/Limpieza";
import { Resumen } from "./pantallas/Resumen";

export default function App() {
  const [pantalla, setPantalla] = useState<Pantalla>(pantallaInicial);
  // El historial de CPU vive acá para no perderse al cambiar de pantalla.
  const { actual, historial } = useEstadoSistema();
  const admin = useCarga(api.esAdmin);
  const esAdmin = admin.datos ?? false;

  const aviso = esDemo ? (
    <p className="vidrio-fuerte mb-4 flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-chico">
      <Info size={15} className="shrink-0 text-petroleo" aria-hidden />
      Vista de demostración: los datos son de ejemplo, no de tu PC.
    </p>
  ) : undefined;

  return (
    <>
    <FondoParticulas cpu={actual?.cpu ?? null} />
    <Shell actual={pantalla} esAdmin={esAdmin} alElegir={setPantalla} aviso={aviso}>
      {pantalla === "resumen" && <Resumen actual={actual} historial={historial} irA={setPantalla} />}
      {pantalla === "apps" && <Apps />}
      {pantalla === "arranque" && <Arranque />}
      {pantalla === "limpieza" && <Limpieza />}
      {pantalla === "windows" && <AjustesWindows esAdmin={esAdmin} />}
    </Shell>
    </>
  );
}

/** `#apps`, `#arranque`… abren directo esa pantalla. */
function pantallaInicial(): Pantalla {
  const pedida = window.location.hash.slice(1);
  return PANTALLAS.find((p) => p.id === pedida)?.id ?? "resumen";
}
