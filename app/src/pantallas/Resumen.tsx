import { useState } from "react";
import { api } from "../api";
import { Boton } from "../componentes/controles";
import { Aviso } from "../componentes/estado";
import { Encabezado, Fila, Lista, Renglon, Seccion } from "../componentes/estructura";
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

  return (
    <>
      <Encabezado titulo="Tu PC ahora" resumen={veredicto(actual)} />

      <div className="mt-6 grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-8 xl:gap-12">
        <div className="pt-1">
          <Renglon
            concepto="Memoria"
            cifra={actual ? `${bytes(actual.ramUsada)} de ${bytes(actual.ramTotal)}` : "…"}
            nota={actual ? porcentaje(proporcion(actual.ramUsada, actual.ramTotal)) : ""}
          />
          <Renglon
            concepto="Disco"
            cifra={actual ? `${bytes(actual.discoUsado)} de ${bytes(actual.discoTotal)}` : "…"}
            nota={actual ? porcentaje(proporcion(actual.discoUsado, actual.discoTotal)) : ""}
          />
          <Renglon concepto="Apps abiertas" cifra={apps.datos ? String(apps.datos.length) : "…"} nota="" />
          <Renglon concepto="Arrancan con Windows" cifra={enInicio === undefined ? "…" : String(enInicio)} nota="" />
        </div>
        <HistorialCpu lecturas={historial} />
      </div>

      <Seccion titulo="Qué podés hacer">
        {mensaje && (
          <div className="mb-3">
            <Aviso tono={mensaje.tono}>{mensaje.texto}</Aviso>
          </div>
        )}
        {!listas ? (
          <p className="border-y border-filete py-4 text-tinta-2" role="status">
            Buscando qué se puede mejorar…
          </p>
        ) : propuestas.length === 0 ? (
          <p className="border-y border-filete py-4 text-tinta-2">Nada para hacer: tu PC está en orden.</p>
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
      </Seccion>

      <Seccion
        titulo="Detalle de consumo de memoria"
        derecha={
          <button type="button" onClick={() => irA("apps")} className="text-chico font-semibold text-accion hover:underline underline-offset-4">
            Ver todas las apps
          </button>
        }
      >
        <div className="border-t border-filete pt-1">
          {(apps.datos ?? []).slice(0, 5).map((a) => (
            <Renglon key={a.id} concepto={a.nombre} cifra={bytes(a.ram)} />
          ))}
        </div>
      </Seccion>
    </>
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
