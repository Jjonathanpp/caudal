import { useState } from "react";
import { api, esDemo } from "./api";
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
    <p className="bg-ambar-suave px-9 py-2 text-chico">
      Vista de demostración con datos de ejemplo. En la app instalada vas a ver los datos reales de tu PC.
    </p>
  ) : undefined;

  return (
    <Shell actual={pantalla} esAdmin={esAdmin} alElegir={setPantalla} aviso={aviso}>
      {pantalla === "resumen" && <Resumen actual={actual} historial={historial} irA={setPantalla} />}
      {pantalla === "apps" && <Apps />}
      {pantalla === "arranque" && <Arranque />}
      {pantalla === "limpieza" && <Limpieza />}
      {pantalla === "windows" && <AjustesWindows esAdmin={esAdmin} />}
    </Shell>
  );
}

/** `#apps`, `#arranque`… abren directo esa pantalla. */
function pantallaInicial(): Pantalla {
  const pedida = window.location.hash.slice(1);
  return PANTALLAS.find((p) => p.id === pedida)?.id ?? "resumen";
}
