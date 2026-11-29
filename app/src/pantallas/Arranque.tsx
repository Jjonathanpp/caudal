import { useState } from "react";
import { api } from "../api";
import { Boton, Interruptor } from "../componentes/controles";
import { Aviso, Cargando, Semaforo, Vacio } from "../componentes/estado";
import { Encabezado, Fila, Lista } from "../componentes/estructura";
import { aErrorApp, type ErrorApp } from "../dominio/errores";
import type { ProgramaInicio } from "../dominio/tipos";
import { useCarga } from "../hooks";

type Mensaje =
  | { tipo: "hecho"; programa: ProgramaInicio; habilitado: boolean }
  | { tipo: "error"; error: ErrorApp };

export function Arranque() {
  const { datos, error, recargar } = useCarga(api.listarArranque);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  async function cambiar(p: ProgramaInicio, habilitar: boolean) {
    setOcupado(p.id);
    try {
      await api.cambiarArranque(p.id, habilitar);
      setMensaje({ tipo: "hecho", programa: p, habilitado: habilitar });
      await recargar();
    } catch (e) {
      setMensaje({ tipo: "error", error: aErrorApp(e) });
    } finally {
      setOcupado(null);
    }
  }

  const programas = datos ?? [];
  const activos = programas.filter((p) => p.habilitado).length;

  return (
    <>
      <Encabezado
        titulo="Al prender la PC"
        resumen={
          datos
            ? `${activos} de ${programas.length} programas arrancan solos con Windows. Desactivarlos no los borra: los podés volver a activar cuando quieras.`
            : undefined
        }
      />

      {mensaje && (
        <div className="mt-5">
          <MensajeArranque mensaje={mensaje} deshacer={cambiar} />
        </div>
      )}

      <div className="mt-5">
        {error ? (
          <Aviso tono="error">{error.mensaje}</Aviso>
        ) : !datos ? (
          <Cargando />
        ) : programas.length === 0 ? (
          <Vacio titulo="No encontramos programas que arranquen solos">
            Cuando un programa se configure para abrirse con Windows, va a aparecer acá.
          </Vacio>
        ) : (
          <Lista etiqueta="Programas que arrancan con Windows">
            {programas.map((p) => (
              <Fila
                key={p.id}
                nombre={p.nombre}
                estado={<Semaforo valor={p.semaforo} contexto="inicio" />}
                detalle={`${p.explicacion} · ${p.requiereAdmin ? "Para todos los usuarios (necesita administrador)" : "Solo tu usuario"}`}
                control={
                  <div className="flex w-32 items-center justify-end gap-3">
                    <span className="text-chico text-tinta-2">{p.habilitado ? "Arranca" : "No arranca"}</span>
                    <Interruptor
                      activo={p.habilitado}
                      etiqueta={`${p.nombre} arranca con Windows`}
                      deshabilitado={p.semaforo === "rojo" || ocupado !== null}
                      alCambiar={(v) => void cambiar(p, v)}
                    />
                  </div>
                }
              />
            ))}
          </Lista>
        )}
      </div>
    </>
  );
}

function MensajeArranque({ mensaje, deshacer }: { mensaje: Mensaje; deshacer: (p: ProgramaInicio, h: boolean) => Promise<void> }) {
  if (mensaje.tipo === "hecho") {
    const { programa, habilitado } = mensaje;
    return (
      <Aviso tono="exito" accion={<Boton onClick={() => void deshacer(programa, !habilitado)}>Deshacer</Boton>}>
        Listo: {programa.nombre} {habilitado ? "vuelve a arrancar" : "ya no arranca"} con Windows.
      </Aviso>
    );
  }
  if (mensaje.error.codigo === "requiereAdmin") {
    return (
      <Aviso tono="error" accion={<AbrirComoAdmin />}>
        Ese programa arranca para todos los usuarios de la PC, así que el cambio necesita permisos de administrador.
      </Aviso>
    );
  }
  return <Aviso tono="error">{mensaje.error.mensaje}</Aviso>;
}

function AbrirComoAdmin() {
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-3">
      {error && <span className="text-chico">{error}</span>}
      <Boton
        variante="accion"
        onClick={() => api.reiniciarComoAdmin().catch((e: unknown) => setError(aErrorApp(e).mensaje))}
      >
        Abrir como administrador
      </Boton>
    </div>
  );
}
