import { Activity, ChevronRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import { api } from "../api";
import { Boton } from "../componentes/controles";
import { Aviso } from "../componentes/estado";
import { Fila, Lista, Panel } from "../componentes/estructura";
import { Capsula, Metrica } from "../componentes/metricas";
import { HistorialCpu } from "../componentes/HistorialCpu";
import type { Pantalla } from "../componentes/Shell";
import { aErrorApp } from "../dominio/errores";
import { bytes, nivel, porcentaje, proporcion } from "../dominio/formato";
import { sugerencias, type Sugerencia } from "../dominio/sugerencias";
import type { EstadoSistema } from "../dominio/tipos";
import { useCarga } from "../hooks";

interface Props {
  actual: EstadoSistema | null;
  historial: number[];
  irA: (p: Pantalla) => void;
}

export function Resumen({ actual, historial, irA }: Props) {
  const apps = useCarga(api.listarApps);
  const arranque = useCarga(api.listarArranque);
  const zonas = useCarga(api.zonasLimpieza);
  const [mensaje, setMensaje] = useState<{ tono: "exito" | "error"; texto: string } | null>(null);
  const [haciendo, setHaciendo] = useState<Sugerencia | null>(null);
  const [confirmando, setConfirmando] = useState<Sugerencia | null>(null);

  const listas = apps.datos && arranque.datos && zonas.datos;
  const propuestas = listas ? sugerencias({ apps: apps.datos!, arranque: arranque.datos!, zonas: zonas.datos! }) : [];

  function pedir(s: Sugerencia) {
    if (s.confirmacion === null) void hacer(s);
    else setConfirmando(s);
  }

  async function hacer(s: Sugerencia) {
    setConfirmando(null);
    setHaciendo(s);
    try {
      const a = s.accion;
      if (a.tipo === "cerrarApp") {
        await api.cerrarApp(a.id, false);
        setMensaje({ tono: "exito", texto: "Le pedimos que se cierre. Si tenía algo sin guardar, te lo va a preguntar." });
      } else if (a.tipo === "desactivarInicio") {
        await api.cambiarArranque(a.id, false);
        setMensaje({ tono: "exito", texto: "Listo: ya no arranca con Windows. Lo podés reactivar en «Al prender la PC»." });
      } else {
        const r = await api.limpiar(a.ids);
        setMensaje({ tono: "exito", texto: `Listo: liberaste ${bytes(r.bytesLiberados)}.` });
      }
      await Promise.all([apps.recargar(), arranque.recargar(), zonas.recargar()]);
    } catch (e) {
      setMensaje({ tono: "error", texto: aErrorApp(e).mensaje });
    } finally {
      setHaciendo(null);
    }
  }

  const enInicio = arranque.datos?.filter((p) => p.habilitado).length;

  const memoria = actual ? proporcion(actual.ramUsada, actual.ramTotal) : null;
  const disco = actual ? proporcion(actual.discoUsado, actual.discoTotal) : null;
  const masMemoria = (apps.datos ?? []).slice().sort((a, b) => b.ram - a.ram).slice(0, 5);
  const mayor = masMemoria[0]?.ram ?? 1;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="font-display text-titulo font-semibold tracking-[-0.02em]">Tu PC ahora</h1>
          <p className="vidrio-fuerte mt-2.5 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5" role="status">
            <Activity size={16} className="shrink-0 text-petroleo" aria-hidden />
            {veredicto(actual)}
          </p>
        </div>
        <nav aria-label="Ir a" className="flex flex-wrap gap-2">
          <Atajo alTocar={() => irA("apps")}>
            {apps.datos ? `${apps.datos.length} apps abiertas` : "Apps abiertas"}
          </Atajo>
          <Atajo alTocar={() => irA("arranque")}>
            {enInicio === undefined ? "Al prender la PC" : `${enInicio} arrancan con Windows`}
          </Atajo>
        </nav>
      </header>

      <div className="mt-5 grid grid-cols-3 gap-3.5">
        <Metrica titulo="Procesador" uso={actual?.cpu ?? null} detalle="Ahora mismo" orden={0} />
        <Metrica
          titulo="Memoria"
          uso={memoria}
          detalle={actual ? `${bytes(actual.ramUsada)} de ${bytes(actual.ramTotal)}` : "…"}
          orden={1}
        />
        <Metrica
          titulo="Disco"
          uso={disco}
          detalle={actual ? `${bytes(actual.discoUsado)} de ${bytes(actual.discoTotal)}` : "…"}
          orden={2}
        />
      </div>

      <div className="mt-3.5 grid gap-3.5 min-[1060px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
        <Panel
          titulo="Uso del procesador"
          orden={3}
          className="flex flex-col"
        >
          <HistorialCpu lecturas={historial} />
        </Panel>

        <Panel titulo="Qué podés hacer" orden={4}>
          {mensaje && (
            <div className="my-2">
              <Aviso tono={mensaje.tono}>{mensaje.texto}</Aviso>
            </div>
          )}
          {!listas ? (
            <p className="py-4 text-tinta-2" role="status">
              Buscando qué se puede mejorar…
            </p>
          ) : propuestas.length === 0 ? (
            <p className="py-4 text-tinta-2">Nada para hacer: tu PC está en orden.</p>
          ) : (
            <Lista etiqueta="Sugerencias">
              {propuestas.map((s) => (
                <Fila
                  key={s.titulo}
                  nombre={s.titulo}
                  detalle={s.detalle}
                  control={
                    <Boton variante="accion" disabled={haciendo !== null || confirmando === s} onClick={() => pedir(s)}>
                      {haciendo === s ? "Un momento…" : s.etiqueta}
                    </Boton>
                  }
                  debajo={
                    confirmando === s && (
                      <Aviso
                        tono="info"
                        accion={
                          <div className="flex gap-2">
                            <Boton onClick={() => setConfirmando(null)}>Cancelar</Boton>
                            <Boton variante="accion" onClick={() => void hacer(s)}>
                              Sí, cerrar
                            </Boton>
                          </div>
                        }
                      >
                        {s.confirmacion}
                      </Aviso>
                    )
                  }
                />
              ))}
            </Lista>
          )}
        </Panel>
      </div>

      <Panel
        titulo="Lo que más memoria usa"
        orden={5}
        className="mt-3.5"
        derecha={
          <button
            type="button"
            onClick={() => irA("apps")}
            className="text-chico font-semibold text-accion underline-offset-4 hover:underline"
          >
            Ver todas las apps
          </button>
        }
      >
        <ul aria-label="Las 5 apps que más memoria usan" className="py-1">
          {masMemoria.map((a) => (
            <li key={a.id} className="grid grid-cols-[minmax(0,13rem)_minmax(0,1fr)_4.5rem] items-center gap-4 py-2">
              <span className="truncate">{a.nombre}</span>
              <Capsula uso={(a.ram / mayor) * 100} />
              <span className="text-right font-semibold whitespace-nowrap">{bytes(a.ram)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}

/** Un acceso directo a otra pantalla, con el dato que la resume. */
function Atajo({ alTocar, children }: { alTocar: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={alTocar}
      className="vidrio-fuerte inline-flex h-9 items-center gap-1.5 rounded-full pr-3 pl-4 text-chico font-semibold text-accion hover:border-accion"
    >
      {children}
      <ChevronRight size={15} aria-hidden />
    </button>
  );
}

const RECURSO = { cpu: "el procesador", ram: "la memoria" } as const;

/** Una línea honesta: si está bien, lo dice; si no, nombra qué la exige. */
function veredicto(e: EstadoSistema | null): string {
  if (e === null) return "Leyendo tu PC…";
  const ram = proporcion(e.ramUsada, e.ramTotal);
  const [recurso, valor] = ram >= e.cpu ? (["ram", ram] as const) : (["cpu", e.cpu] as const);
  const n = nivel(valor);
  if (n === "tranquila") return "Está tranquila. No hace falta hacer nada.";
  return `Está ${n}: ${RECURSO[recurso]} está al ${porcentaje(valor)}.`;
}
