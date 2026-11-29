import { useCallback, useEffect, useRef, useState } from "react";
import { api, escucharEstado } from "./api";
import { aErrorApp, type ErrorApp } from "./dominio/errores";
import type { EstadoSistema } from "./dominio/tipos";

/** 30 lecturas cada 2 segundos: el último minuto. */
export const LECTURAS_HISTORIAL = 30;

/** Estado de la PC en vivo, con el historial de CPU del último minuto. */
export function useEstadoSistema() {
  const [actual, setActual] = useState<EstadoSistema | null>(null);
  const [historial, setHistorial] = useState<number[]>([]);

  useEffect(() => {
    const recibir = (e: EstadoSistema) => {
      setActual(e);
      setHistorial((h) => [...h, e.cpu].slice(-LECTURAS_HISTORIAL));
    };
    void api.estadoSistema().then(recibir, () => undefined);
    return escucharEstado(recibir);
  }, []);

  return { actual, historial };
}

export interface Carga<T> {
  datos: T | null;
  error: ErrorApp | null;
  cargando: boolean;
  recargar: () => Promise<void>;
}

/** Carga algo del backend y permite volver a cargarlo. */
export function useCarga<T>(cargar: () => Promise<T>): Carga<T> {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<ErrorApp | null>(null);
  const [cargando, setCargando] = useState(true);
  const cargarRef = useRef(cargar);
  cargarRef.current = cargar;

  const recargar = useCallback(async () => {
    setCargando(true);
    try {
      setDatos(await cargarRef.current());
      setError(null);
    } catch (e) {
      setError(aErrorApp(e));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  return { datos, error, cargando, recargar };
}
