import { useEffect, useState } from "react";
import { api } from "../api";
import { Boton } from "../componentes/controles";
import { Aviso, Cargando, Vacio } from "../componentes/estado";
import { Cifra, Encabezado, Fila, Lista, Panel } from "../componentes/estructura";
import { aErrorApp } from "../dominio/errores";
import { bytes } from "../dominio/formato";
import { seleccionInicial } from "../dominio/limpieza";
import type { ResultadoLimpieza } from "../dominio/tipos";
import { useCarga } from "../hooks";

export function Limpieza() {
  const { datos, error, recargar } = useCarga(api.zonasLimpieza);
  const [elegidas, setElegidas] = useState<Set<string>>(new Set());
  const [limpiando, setLimpiando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoLimpieza | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);

  const zonas = datos ?? [];
  useEffect(() => {
    setElegidas(seleccionInicial(datos ?? []));
  }, [datos]);

  const total = zonas.reduce((s, z) => s + z.medicion.bytes, 0);
  const aLiberar = zonas.filter((z) => elegidas.has(z.id)).reduce((s, z) => s + z.medicion.bytes, 0);

  const alternar = (id: string) =>
    setElegidas((actual) => {
      const nueva = new Set(actual);
      if (!nueva.delete(id)) nueva.add(id);
      return nueva;
    });

  async function limpiar() {
    setLimpiando(true);
    setFallo(null);
    try {
      setResultado(await api.limpiar([...elegidas]));
      await recargar();
    } catch (e) {
      setFallo(aErrorApp(e).mensaje);
    } finally {
      setLimpiando(false);
    }
  }

  return (
    <>
      <Encabezado
        titulo="Limpieza"
        resumen={datos ? (total > 0 ? `Podés liberar ${bytes(total)}.` : "No hay nada para limpiar por ahora.") : "Midiendo cuánto se puede liberar…"}
      />

      {(resultado || fallo) && (
        <div className="mt-5">
          {fallo ? (
            <Aviso tono="error">{fallo}</Aviso>
          ) : (
            resultado && (
              <Aviso tono="exito">
                Listo: liberaste {bytes(resultado.bytesLiberados)}.
                {resultado.archivosOmitidos > 0 &&
                  ` ${resultado.archivosOmitidos} archivos estaban en uso y quedaron; no pasa nada.`}
              </Aviso>
            )
          )}
        </div>
      )}

      <Panel className="mt-5" orden={1}>
        {error ? (
          <Aviso tono="error">{error.mensaje}</Aviso>
        ) : !datos ? (
          <Cargando texto="Midiendo…" />
        ) : zonas.length === 0 ? (
          <Vacio titulo="Nada para limpiar">En esta PC no encontramos temporales ni papelera para vaciar.</Vacio>
        ) : (
          <>
            <Lista etiqueta="Qué se puede limpiar">
              {zonas.map((z) => (
                <Fila
                  key={z.id}
                  nombre={z.nombre}
                  detalle={`${z.descripcion} ${z.medicion.archivos.toLocaleString("es-AR")} archivos.`}
                  cifras={<Cifra etiqueta="Tamaño" valor={bytes(z.medicion.bytes)} />}
                  control={
                    <input
                      type="checkbox"
                      aria-label={`Incluir ${z.nombre}`}
                      checked={elegidas.has(z.id)}
                      disabled={z.medicion.bytes === 0 || limpiando}
                      onChange={() => alternar(z.id)}
                      className="size-5 accent-accion"
                    />
                  }
                />
              ))}
            </Lista>
            <div className="-mx-5 mt-2 -mb-3 flex items-center justify-between gap-8 rounded-b-panel border-t border-filete bg-hundido px-5 py-4">
              <p className="max-w-[52ch] text-chico text-tinta-2">
                Solo borramos temporales de más de un día, porque los más nuevos pueden estar en uso. Tus documentos, fotos y
                descargas no se tocan. La papelera solo se vacía si la marcás: eso no se puede deshacer.
              </p>
              <Boton variante="accion" disabled={aLiberar === 0 || limpiando} onClick={() => void limpiar()}>
                {limpiando ? "Limpiando…" : `Limpiar ${bytes(aLiberar)}`}
              </Boton>
            </div>
          </>
        )}
      </Panel>
    </>
  );
}
