import { useEffect, useRef } from "react";
import {
  avanzar,
  cantidadPara,
  crearParticulas,
  opacidad,
  tocaDibujar,
  velocidadPorCpu,
  type Particula,
} from "../dominio/particulas";

const CUADROS_POR_SEGUNDO = 30;
/** Cuánto se borra el cuadro anterior en cada paso: deja una estela corta. */
const ESTELA = 0.14;
const OPACIDAD_MAXIMA = 0.5;
const AVANCE_DEL_CAMPO = 0.004;

/**
 * El caudal de fondo, que respira con el procesador. Para no gastar lo que la
 * app ayuda a ahorrar, solo se mueve con la ventana visible y en foco; con
 * «reducir movimiento» queda un cuadro quieto.
 */
export function FondoParticulas({ cpu }: { cpu: number | null }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const cpuActual = useRef(cpu);
  cpuActual.current = cpu;

  useEffect(() => {
    const canvas = lienzo.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const quieto = matchMedia("(prefers-reduced-motion: reduce)");
    const oscuro = matchMedia("(prefers-color-scheme: dark)");
    let particulas: Particula[] = [];
    let color = "0 0 0";
    let cuadro = 0;
    let ultimo = 0;
    let t = 0;

    const leerColor = () => {
      color = getComputedStyle(document.documentElement).getPropertyValue("--particula").trim();
    };

    const medir = () => {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
      particulas = crearParticulas(cantidadPara(innerWidth, innerHeight), innerWidth, innerHeight, Math.random);
    };

    const dibujar = () => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgb(0 0 0 / ${ESTELA})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";
      for (const p of particulas) {
        ctx.fillStyle = `rgb(${color} / ${opacidad(p) * OPACIDAD_MAXIMA})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.tamano, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const cuadroQuieto = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      dibujar();
    };

    const puedeMoverse = () => !document.hidden && document.hasFocus() && !quieto.matches;

    const paso = (ahora: number) => {
      cuadro = 0;
      if (!puedeMoverse()) return;
      if (tocaDibujar(ahora, ultimo, CUADROS_POR_SEGUNDO)) {
        ultimo = ahora;
        t += AVANCE_DEL_CAMPO;
        const velocidad = velocidadPorCpu(cpuActual.current);
        particulas = particulas.map((p) => avanzar(p, canvas.width, canvas.height, t, velocidad, Math.random));
        dibujar();
      }
      cuadro = requestAnimationFrame(paso);
    };

    const seguir = () => {
      if (cuadro === 0 && puedeMoverse()) cuadro = requestAnimationFrame(paso);
    };
    const alCambiarTamano = () => {
      medir();
      cuadroQuieto();
    };
    const alCambiarTema = () => {
      leerColor();
      cuadroQuieto();
    };

    leerColor();
    medir();
    cuadroQuieto();
    seguir();

    addEventListener("resize", alCambiarTamano);
    addEventListener("focus", seguir);
    document.addEventListener("visibilitychange", seguir);
    quieto.addEventListener("change", seguir);
    oscuro.addEventListener("change", alCambiarTema);
    return () => {
      cancelAnimationFrame(cuadro);
      removeEventListener("resize", alCambiarTamano);
      removeEventListener("focus", seguir);
      document.removeEventListener("visibilitychange", seguir);
      quieto.removeEventListener("change", seguir);
      oscuro.removeEventListener("change", alCambiarTema);
    };
  }, []);

  return <canvas ref={lienzo} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
