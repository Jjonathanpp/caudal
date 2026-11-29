import { useState } from "react";
import { api } from "../api";
import { Boton, Interruptor } from "../componentes/controles";
import { Aviso, Cargando, Semaforo } from "../componentes/estado";
import { Encabezado, Fila, Lista, Seccion } from "../componentes/estructura";
import { AvisoModoAdmin } from "../componentes/ModoAdmin";
import { agruparAjustes, puedeCambiarse, recomendados } from "../dominio/ajustes";
import { aErrorApp } from "../dominio/errores";
import type { Ajuste } from "../dominio/tipos";
import { useCarga } from "../hooks";

type Mensaje = { tono: "exito" | "error"; texto: string };

export function AjustesWindows({ esAdmin }: { esAdmin: boolean }) {
  const { datos, error, recargar } = useCarga(api.listarAjustes);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);

  const ajustes = datos ?? [];
  const aplicados = ajustes.filter((a) => a.estado === "aplicado").length;
  const sugeridos = recomendados(ajustes, esAdmin);
  const faltaAdmin = !esAdmin && ajustes.some((a) => a.requiereAdmin && a.estado !== "aplicado");

  async function hacer(tarea: () => Promise<string>) {
    setOcupado(true);
    setConfirmando(null);
    try {
      setMensaje({ tono: "exito", texto: await tarea() });
    } catch (e) {
      setMensaje({ tono: "error", texto: aErrorApp(e).mensaje });
    } finally {
      await recargar();
      setOcupado(false);
    }
  }

  const cambiar = (a: Ajuste, aplicar: boolean) =>
    hacer(async () => {
      await (aplicar ? api.aplicarAjuste(a.id) : api.deshacerAjuste(a.id));
      if (a.tipo === "app") return aplicar ? `Listo: se desinstaló. ${a.nota ?? ""}` : "Se abrió la Microsoft Store.";
      return aplicar ? `Listo: «${a.nombre}» quedó aplicado. ${a.nota ?? ""}` : `Listo: «${a.nombre}» volvió a como estaba.`;
    });

  const aplicarRecomendados = () =>
    hacer(async () => {
      for (const a of sugeridos) await api.aplicarAjuste(a.id);
      return `Listo: se aplicaron ${sugeridos.length} ajustes. Algunos se notan después de reiniciar.`;
    });

  return (
    <>
      <Encabezado
        titulo="Ajustes de Windows"
        resumen={
          datos ? `${aplicados} de ${ajustes.length} aplicados. Todo se puede deshacer: la app guarda cómo estaba cada cosa.` : undefined
        }
        derecha={
          <Boton variante="accion" disabled={ocupado || sugeridos.length === 0} onClick={() => void aplicarRecomendados()}>
            {sugeridos.length > 0 ? `Aplicar lo recomendado (${sugeridos.length})` : "Lo recomendado ya está"}
          </Boton>
        }
      />

      <div className="mt-5 space-y-3">
        {faltaAdmin && (
          <AvisoModoAdmin motivo="Varios de estos ajustes cambian Windows para todos los usuarios de esta PC, por eso Windows pide permiso de administrador. Los que son solo tuyos funcionan igual." />
        )}
        {mensaje && <Aviso tono={mensaje.tono}>{mensaje.texto}</Aviso>}
      </div>

      {error ? (
        <div className="mt-5">
          <Aviso tono="error">{error.mensaje}</Aviso>
        </div>
      ) : !datos ? (
        <Cargando texto="Revisando cómo está tu Windows…" />
      ) : (
        agruparAjustes(ajustes).map((g) => (
          <Seccion key={g.categoria} titulo={g.titulo}>
            <p className="mb-2 text-chico text-tinta-2">{g.descripcion}</p>
            <Lista etiqueta={g.titulo}>
              {g.ajustes.map((a) => (
                <Fila
                  key={a.id}
                  nombre={a.nombre}
                  estado={a.riesgo !== "verde" && <Semaforo valor={a.riesgo} contexto="ajuste" />}
                  detalle={detalle(a, esAdmin)}
                  control={
                    a.tipo === "app" ? (
                      <ControlApp a={a} ocupado={ocupado} esAdmin={esAdmin} confirmar={() => setConfirmando(a.id)} abrirTienda={() => void cambiar(a, false)} />
                    ) : (
                      <Interruptor
                        activo={a.estado === "aplicado"}
                        etiqueta={a.nombre}
                        deshabilitado={ocupado || !puedeCambiarse(a, esAdmin)}
                        alCambiar={(v) => void cambiar(a, v)}
                      />
                    )
                  }
                  debajo={
                    confirmando === a.id && (
                      <Aviso
                        tono="info"
                        accion={
                          <div className="flex gap-2">
                            <Boton onClick={() => setConfirmando(null)}>Cancelar</Boton>
                            <Boton variante="accion" onClick={() => void cambiar(a, true)}>
                              Sí, desinstalar
                            </Boton>
                          </div>
                        }
                      >
                        ¿Desinstalar {a.nombre.replace(/^Desinstalar /, "")}? La podés volver a instalar desde la Microsoft Store.
                      </Aviso>
                    )
                  }
                />
              ))}
            </Lista>
          </Seccion>
        ))
      )}
    </>
  );
}

/** Explicación, la nota y por qué no se puede tocar, en una sola línea de lectura. */
function detalle(a: Ajuste, esAdmin: boolean): string {
  const partes = [a.explicacion, a.nota];
  if (a.estado === "parcial") partes.push("Windows volvió atrás una parte: aplicalo de nuevo.");
  if (a.estado === "noAplica") partes.push("No se puede usar en esta PC.");
  else if (a.requiereAdmin && !esAdmin) partes.push("Necesita modo administrador.");
  return partes.filter(Boolean).join(" ");
}

interface ControlAppProps {
  a: Ajuste;
  ocupado: boolean;
  esAdmin: boolean;
  confirmar: () => void;
  abrirTienda: () => void;
}

function ControlApp({ a, ocupado, esAdmin, confirmar, abrirTienda }: ControlAppProps) {
  if (a.estado === "aplicado") {
    return (
      <Boton disabled={ocupado} onClick={abrirTienda}>
        Volver a instalar
      </Boton>
    );
  }
  return (
    <Boton disabled={ocupado || !puedeCambiarse(a, esAdmin)} onClick={confirmar}>
      {a.estado === "noAplica" ? "No disponible" : "Desinstalar"}
    </Boton>
  );
}
