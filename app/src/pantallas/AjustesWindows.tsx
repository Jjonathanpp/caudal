import { Lock } from "lucide-react";
import { useState, type ReactNode } from "react";
import { api } from "../api";
import { Boton, Interruptor } from "../componentes/controles";
import { Aviso, Cargando, Semaforo } from "../componentes/estado";
import { Encabezado, Fila, Lista, Panel } from "../componentes/estructura";
import { AvisoModoAdmin } from "../componentes/ModoAdmin";
import { agruparAjustes, controlDe, recomendados, textoEstado } from "../dominio/ajustes";
import { aErrorApp, type ErrorApp } from "../dominio/errores";
import type { Ajuste } from "../dominio/tipos";
import { useCarga } from "../hooks";

/** Lo que se muestra debajo de un ajuste: justo donde la persona tocó, nunca arriba de todo. */
type EstadoFila =
  | { tipo: "trabajando"; aplicando: boolean }
  | { tipo: "hecho"; aplicado: boolean; texto: string }
  | { tipo: "error"; error: ErrorApp }
  | { tipo: "porQuePermiso" }
  | { tipo: "confirmandoDesinstalar" };

type Mensaje = { tono: "exito" | "error"; texto: string };
type Marcar = (id: string, estado: EstadoFila | null) => void;
type Cambiar = (a: Ajuste, aplicar: boolean) => Promise<void>;

const MOTIVO_ADMIN =
  "Este ajuste cambia Windows para todos los usuarios de esta PC, por eso Windows pide permiso de administrador.";

export function AjustesWindows({ esAdmin }: { esAdmin: boolean }) {
  const { datos, error, recargar } = useCarga(api.listarAjustes);
  const [filas, setFilas] = useState<Record<string, EstadoFila>>({});
  const [general, setGeneral] = useState<Mensaje | null>(null);
  const [todos, setTodos] = useState(false);

  const ajustes = datos ?? [];
  const aplicados = ajustes.filter((a) => a.estado === "aplicado").length;
  const sugeridos = recomendados(ajustes, esAdmin);
  const faltaAdmin = !esAdmin && ajustes.some((a) => a.requiereAdmin && a.estado !== "aplicado");
  const ocupado = todos || Object.values(filas).some((f) => f.tipo === "trabajando");

  const marcar: Marcar = (id, estado) =>
    setFilas(({ [id]: _, ...resto }) => (estado ? { ...resto, [id]: estado } : resto));

  const cambiar: Cambiar = async (a, aplicar) => {
    marcar(a.id, { tipo: "trabajando", aplicando: aplicar });
    try {
      await (aplicar ? api.aplicarAjuste(a.id) : api.deshacerAjuste(a.id));
      marcar(a.id, { tipo: "hecho", aplicado: aplicar, texto: textoHecho(a, aplicar) });
    } catch (e) {
      marcar(a.id, { tipo: "error", error: aErrorApp(e) });
    } finally {
      await recargar();
    }
  };

  async function aplicarRecomendados() {
    setTodos(true);
    setGeneral(null);
    let hechos = 0;
    for (const a of sugeridos) {
      try {
        await api.aplicarAjuste(a.id);
        hechos++;
      } catch (e) {
        marcar(a.id, { tipo: "error", error: aErrorApp(e) });
      }
    }
    setGeneral(
      hechos === sugeridos.length
        ? { tono: "exito", texto: `Listo: se aplicaron los ${hechos}. Algunos se notan después de reiniciar.` }
        : { tono: "error", texto: `Se aplicaron ${hechos} de ${sugeridos.length}. Debajo de cada uno dice qué pasó.` },
    );
    await recargar();
    setTodos(false);
  }

  return (
    <>
      <Encabezado
        titulo="Ajustes de Windows"
        resumen={
          datos ? `${aplicados} de ${ajustes.length} aplicados. Todo se puede deshacer: la app guarda cómo estaba cada cosa.` : undefined
        }
        derecha={
          <Boton variante="accion" disabled={ocupado || sugeridos.length === 0} onClick={() => void aplicarRecomendados()}>
            {todos ? "Aplicando…" : sugeridos.length > 0 ? `Aplicar lo recomendado (${sugeridos.length})` : "Lo recomendado ya está"}
          </Boton>
        }
      />

      <div className="mt-5 space-y-3">
        {general && <Aviso tono={general.tono}>{general.texto}</Aviso>}
        {faltaAdmin && (
          <AvisoModoAdmin motivo="Los ajustes con «Necesita permiso» cambian Windows para todos los usuarios de esta PC, por eso Windows pide permiso de administrador. Los que son solo tuyos funcionan igual." />
        )}
      </div>

      {error ? (
        <div className="mt-5">
          <Aviso tono="error">{error.mensaje}</Aviso>
        </div>
      ) : !datos ? (
        <Cargando texto="Revisando cómo está tu Windows…" />
      ) : (
        agruparAjustes(ajustes).map((g, i) => (
          <Panel key={g.categoria} titulo={g.titulo} descripcion={g.descripcion} orden={i} className="mt-3.5">
            <Lista etiqueta={g.titulo}>
              {g.ajustes.map((a) => (
                <Fila
                  key={a.id}
                  nombre={a.nombre}
                  estado={a.riesgo !== "verde" && <Semaforo valor={a.riesgo} contexto="ajuste" />}
                  detalle={detalle(a)}
                  control={
                    <ControlAjuste a={a} esAdmin={esAdmin} fila={filas[a.id]} ocupado={ocupado} marcar={marcar} cambiar={cambiar} />
                  }
                  debajo={<DebajoAjuste a={a} fila={filas[a.id]} marcar={marcar} cambiar={cambiar} />}
                />
              ))}
            </Lista>
          </Panel>
        ))
      )}
    </>
  );
}

/** Qué pasó, dicho en simple. Solo se dice «Listo» si el núcleo confirmó que el cambio quedó. */
function textoHecho(a: Ajuste, aplicado: boolean): string {
  if (a.tipo === "app") {
    return aplicado ? `Listo: se desinstaló. ${a.nota ?? ""}` : "Se abrió la Microsoft Store para volver a instalarla.";
  }
  return aplicado ? `Listo: quedó aplicado. ${a.nota ?? ""}` : "Listo: volvió a como estaba.";
}

/** Explicación y nota en una sola lectura; el permiso lo dice el control. */
function detalle(a: Ajuste): string {
  const partes = [a.explicacion, a.nota];
  if (a.estado === "parcial") partes.push("Windows volvió atrás una parte: aplicalo de nuevo.");
  if (a.estado === "noAplica") partes.push("No se puede usar en esta PC.");
  return partes.filter(Boolean).join(" ");
}

interface PropsFila {
  a: Ajuste;
  fila: EstadoFila | undefined;
  marcar: Marcar;
  cambiar: Cambiar;
}

/** El control de cada ajuste, siempre con su estado en palabras al lado. */
function ControlAjuste({ a, esAdmin, fila, ocupado, marcar, cambiar }: PropsFila & { esAdmin: boolean; ocupado: boolean }) {
  const estado =
    fila?.tipo === "trabajando" ? (fila.aplicando ? "Aplicando…" : "Volviendo…") : textoEstado(a.estado);
  const conEstado = (control: ReactNode) => (
    <div className="flex items-center justify-end gap-3">
      <span className="text-chico whitespace-nowrap text-tinta-2" aria-live="polite">
        {estado}
      </span>
      {control}
    </div>
  );

  switch (controlDe(a, esAdmin)) {
    case "noDisponible":
      return <span className="text-chico text-tinta-2">No disponible en esta PC</span>;
    case "permiso": {
      const abierto = fila?.tipo === "porQuePermiso";
      return conEstado(
        <Boton aria-expanded={abierto} onClick={() => marcar(a.id, abierto ? null : { tipo: "porQuePermiso" })}>
          <Lock size={15} aria-hidden /> Necesita permiso
        </Boton>,
      );
    }
    case "app":
      return a.estado === "aplicado" ? (
        <Boton disabled={ocupado} onClick={() => void cambiar(a, false)}>
          Volver a instalar
        </Boton>
      ) : (
        <Boton disabled={ocupado} onClick={() => marcar(a.id, { tipo: "confirmandoDesinstalar" })}>
          Desinstalar
        </Boton>
      );
    case "interruptor":
      return conEstado(
        <Interruptor
          activo={a.estado === "aplicado"}
          etiqueta={a.nombre}
          deshabilitado={ocupado}
          alCambiar={(v) => void cambiar(a, v)}
        />,
      );
  }
}

/** Lo que pasó con ese ajuste, debajo del mismo ajuste. */
function DebajoAjuste({ a, fila, marcar, cambiar }: PropsFila) {
  if (!fila) return null;
  switch (fila.tipo) {
    case "trabajando":
      return null;
    case "porQuePermiso":
      return <AvisoModoAdmin motivo={MOTIVO_ADMIN} />;
    case "confirmandoDesinstalar":
      return (
        <Aviso
          tono="info"
          accion={
            <div className="flex gap-2">
              <Boton onClick={() => marcar(a.id, null)}>Cancelar</Boton>
              <Boton variante="accion" onClick={() => void cambiar(a, true)}>
                Sí, desinstalar
              </Boton>
            </div>
          }
        >
          ¿Desinstalar {a.nombre.replace(/^Desinstalar /, "")}? La podés volver a instalar desde la Microsoft Store.
        </Aviso>
      );
    case "hecho":
      return (
        <Aviso
          tono="exito"
          accion={a.tipo === "registro" && <Boton onClick={() => void cambiar(a, !fila.aplicado)}>Deshacer</Boton>}
        >
          {fila.texto}
        </Aviso>
      );
    case "error":
      return fila.error.codigo === "requiereAdmin" ? (
        <AvisoModoAdmin motivo={MOTIVO_ADMIN} />
      ) : (
        <Aviso tono="error">{fila.error.mensaje}</Aviso>
      );
  }
}
