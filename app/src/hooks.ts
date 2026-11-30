import { useCallback, useEffect, useRef, useState } from "react";
import { api, esDemo, escucharEstado } from "./api";
import { historialDeEjemplo } from "./demo";
import { valorEnElTiempo } from "./dominio/animacion";
import { aErrorApp, type ErrorApp } from "./dominio/errores";
import type { EstadoSistema } from "./dominio/tipos";

/** 30 lecturas cada 2 segundos: el último minuto. */
export const LECTURAS_HISTORIAL = 30;

/** Estado de la PC en vivo, con el historial de CPU del último minuto. */
export function useEstadoSistema() {
  const [actual, setActual] = useState<EstadoSistema | null>(null);
  // En la vista de demostración arranca con un minuto de ejemplo para ver el gráfico.
  const [historial, setHistorial] = useState<number[]>(() => (esDemo ? historialDeEjemplo() : []));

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

const DURACION_CONTADOR = 700;

/**
 * La cifra que se muestra mientras va hacia `objetivo`: sube rápido y frena al
 * final. Con «reducir movimiento» salta directo.
 */
export function useContador(objetivo: number): number {
  const [mostrado, setMostrado] = useState(0);
  const actual = useRef(0);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      actual.current = objetivo;
      setMostrado(objetivo);
      return;
    }
    const desde = actual.current;
    const inicio = performance.now();
    let cuadro = 0;
    const paso = (ahora: number) => {
      const valor = valorEnElTiempo(desde, objetivo, ahora - inicio, DURACION_CONTADOR);
      actual.current = valor;
      setMostrado(valor);
      if (valor !== objetivo) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [objetivo]);

  return mostrado;
}
