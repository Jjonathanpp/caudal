import { RefreshCw, Search } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { Boton, SelectorPildora } from "../componentes/controles";
import { Aviso, Cargando, Semaforo, Vacio } from "../componentes/estado";
import { Cifra, Encabezado, Fila, Lista, Panel } from "../componentes/estructura";
import { arrancaConWindows } from "../dominio/arranque";
import { aErrorApp } from "../dominio/errores";
import { bytes, porcentaje } from "../dominio/formato";
import type { App, ProgramaInicio } from "../dominio/tipos";
import { useCarga } from "../hooks";

type Orden = "ram" | "cpu";
type EstadoFila =
  | { tipo: "porQueNo" }
  | { tipo: "confirmando" }
  | { tipo: "pedido"; sinInicio: boolean }
  | { tipo: "cerrada"; sinInicio: boolean }
  | { tipo: "error"; mensaje: string };

const normalizar = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function Apps() {
  const { datos, error, cargando, recargar } = useCarga(api.listarApps);
  const arranque = useCarga(api.listarArranque);
  const [busqueda, setBusqueda] = useState("");
  const [verWindows, setVerWindows] = useState(false);
  const [orden, setOrden] = useState<Orden>("ram");
  const [filas, setFilas] = useState<Record<string, EstadoFila>>({});

  const todas = datos ?? [];
  const deWindows = todas.filter((a) => a.semaforo === "rojo").length;
  const visibles = todas
    .filter((a) => verWindows || a.semaforo !== "rojo")
    .filter((a) => normalizar(`${a.nombre} ${a.exe}`).includes(normalizar(busqueda.trim())))
    .sort((a, b) => b[orden] - a[orden]);
  const memoria = todas.reduce((s, a) => s + a.ram, 0);

  const marcar = (id: string, estado: EstadoFila | null) =>
    setFilas(({ [id]: _, ...resto }) => (estado ? { ...resto, [id]: estado } : resto));

  async function cerrar(app: App, forzar: boolean, inicio: ProgramaInicio | null = null) {
    try {
      if (inicio) {
        await api.cambiarArranque(inicio.id, false);
        void arranque.recargar();
      }
      const como = await api.cerrarApp(app.id, forzar);
      marcar(app.id, { tipo: como === "amable" ? "pedido" : "cerrada", sinInicio: inicio !== null });
      if (como === "forzado") setTimeout(() => void recargar().then(() => marcar(app.id, null)), 1500);
    } catch (e) {
      marcar(app.id, { tipo: "error", mensaje: aErrorApp(e).mensaje });
    }
  }

  return (
    <>
      <Encabezado
        titulo="Apps abiertas"
        resumen={datos ? `${todas.length} apps usando ${bytes(memoria)} de memoria.` : undefined}
        derecha={
          <Boton onClick={() => void recargar()} disabled={cargando}>
            <RefreshCw size={16} aria-hidden /> Actualizar
          </Boton>
        }
      />

      <div className="vidrio-fuerte aparece mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-panel p-2 pr-3">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Buscar una app</span>
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-tinta-2" aria-hidden />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar una app"
            className="h-9 w-full rounded-full border border-borde bg-hundido pr-3 pl-9 text-tinta placeholder:text-tinta-2 focus:border-accion focus:outline-none"
          />
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={verWindows} onChange={(e) => setVerWindows(e.target.checked)} className="size-4 accent-accion" />
          Mostrar las de Windows ({deWindows})
        </label>
        <SelectorPildora
          etiqueta="Ordenar por"
          valor={orden}
          alCambiar={setOrden}
          opciones={[
            { valor: "ram", texto: "Memoria" },
            { valor: "cpu", texto: "Procesador" },
          ]}
        />
      </div>

      <Panel className="mt-3.5" orden={1}>
        {error ? (
          <Aviso tono="error">{error.mensaje}</Aviso>
        ) : !datos ? (
          <Cargando />
        ) : visibles.length === 0 ? (
          <Vacio titulo="No hay apps con ese nombre">Probá con otra palabra o mostrá también las de Windows.</Vacio>
        ) : (
          <>
            <div className="flex justify-end gap-5 pt-1 pb-1.5 pr-[6.75rem] text-right text-chico text-tinta-2" aria-hidden>
              <span className="w-16">Procesador</span>
              <span className="w-20">Memoria</span>
            </div>
            <Lista etiqueta="Apps abiertas">
              {visibles.map((a) => (
                <FilaApp
                  key={a.id}
                  app={a}
                  inicio={arrancaConWindows(a, arranque.datos ?? [])}
                  estado={filas[a.id]}
                  marcar={marcar}
                  cerrar={cerrar}
                />
              ))}
            </Lista>
          </>
        )}
      </Panel>
    </>
  );
}

interface FilaAppProps {
  app: App;
  inicio: ProgramaInicio | null;
  estado: EstadoFila | undefined;
  marcar: (id: string, e: EstadoFila | null) => void;
  cerrar: (app: App, forzar: boolean, inicio?: ProgramaInicio | null) => Promise<void>;
}

function FilaApp({ app, inicio, estado, marcar, cerrar }: FilaAppProps) {
  const protegida = app.semaforo === "rojo";
  const procesos = app.procesos > 1 ? ` · ${app.procesos} procesos` : "";
  const alPrender = inicio ? " · Arranca con Windows" : "";
  return (
    <Fila
      nombre={app.nombre}
      estado={<Semaforo valor={app.semaforo} contexto="app" />}
      detalle={`${app.explicacion}${procesos}${alPrender}`}
      cifras={
        <>
          <Cifra etiqueta="Procesador" valor={porcentaje(app.cpu)} ancho="w-16" />
          <Cifra etiqueta="Memoria" valor={bytes(app.ram)} />
        </>
      }
      control={
        protegida ? (
          <Boton
            className="w-[5.5rem] justify-center"
            aria-expanded={estado?.tipo === "porQueNo"}
            onClick={() => marcar(app.id, estado?.tipo === "porQueNo" ? null : { tipo: "porQueNo" })}
          >
            ¿Por qué no?
          </Boton>
        ) : (
          <Boton
            className="w-[5.5rem] justify-center"
            disabled={estado?.tipo === "confirmando"}
            onClick={() => marcar(app.id, { tipo: "confirmando" })}
          >
            Cerrar
          </Boton>
        )
      }
      debajo={<DetalleCierre app={app} inicio={inicio} estado={estado} marcar={marcar} cerrar={cerrar} />}
    />
  );
}

function DetalleCierre({ app, inicio, estado, marcar, cerrar }: FilaAppProps) {
  if (!estado) return null;
  switch (estado.tipo) {
    case "porQueNo":
      return (
        <Aviso tono="info">
          {app.siSeCierra
            ? `Si se cerrara: ${app.siSeCierra}`
            : "Es parte de Windows o de otro usuario de esta PC. Si se cerrara, algo podría dejar de funcionar."}{" "}
          Por eso esta app no te deja cerrarlo.
        </Aviso>
      );
    case "confirmando":
      return inicio ? (
        <Aviso tono="info">
          ¿Cerrar {app.nombre}? Si tiene algo sin guardar, te lo va a preguntar antes. Arranca con Windows: si solo la
          cerrás, vuelve a abrirse la próxima vez que prendas la PC.
          <div className="mt-2.5 flex flex-wrap gap-2">
            <Boton variante="accion" onClick={() => void cerrar(app, false, inicio)}>
              Cerrar y que no vuelva
            </Boton>
            <Boton onClick={() => void cerrar(app, false)}>Solo cerrar</Boton>
            <Boton onClick={() => marcar(app.id, null)}>Cancelar</Boton>
          </div>
        </Aviso>
      ) : (
        <Aviso
          tono="info"
          accion={
            <div className="flex gap-2">
              <Boton onClick={() => marcar(app.id, null)}>Cancelar</Boton>
              <Boton variante="accion" onClick={() => void cerrar(app, false)}>
                Sí, cerrar
              </Boton>
            </div>
          }
        >
          ¿Cerrar {app.nombre}? Si tiene algo sin guardar, te lo va a preguntar antes.
        </Aviso>
      );
    case "pedido":
      return (
        <Aviso tono="info" accion={<Boton onClick={() => void cerrar(app, true)}>Forzar cierre</Boton>}>
          Le pedimos a {app.nombre} que se cierre. Si no responde, podés forzarlo, pero se pierde lo que no guardaste.
          {estado.sinInicio && " Ya no arranca con Windows."}
        </Aviso>
      );
    case "cerrada":
      return (
        <Aviso tono="exito">
          {app.nombre} se cerró.{estado.sinInicio && " Ya no arranca con Windows."}
        </Aviso>
      );
    case "error":
      return <Aviso tono="error">{estado.mensaje}</Aviso>;
  }
}
