// Datos de ejemplo para ver la interfaz en un navegador. No son de ninguna PC
// real: la interfaz lo avisa con una franja de «Vista de demostración».

import type {
  App,
  Cierre,
  EstadoSistema,
  ProgramaInicio,
  ResultadoLimpieza,
  Zona,
} from "./dominio/tipos";

const MB = 1024 ** 2;
const GB = 1024 ** 3;

function app(id: string, nombre: string, semaforo: App["semaforo"], ram: number, cpu: number, procesos: number, explicacion: string, categoria: string): App {
  return { id, nombre, exe: id, ruta: null, categoria, explicacion, semaforo, procesos, cpu, ram };
}

let apps: App[] = [
  app("chrome.exe", "Google Chrome", "verde", 1.9 * GB, 6.2, 24, "Navegador web. Cada pestaña suma memoria: cerrá las que no uses.", "navegador"),
  app("ms-teams.exe", "Microsoft Teams", "verde", 820 * MB, 1.4, 6, "Videollamadas y chat. Usa bastante memoria aunque no lo estés usando.", "comunicacion"),
  app("msmpeng.exe", "Antivirus de Windows", "rojo", 310 * MB, 0.8, 1, "Microsoft Defender protegiendo la PC. A veces usa mucho disco mientras analiza: es normal.", "seguridad"),
  app("spotify.exe", "Spotify", "verde", 290 * MB, 0.6, 5, "Música. No necesita arrancar con Windows.", "multimedia"),
  app("onedrive.exe", "OneDrive", "amarillo", 180 * MB, 0.2, 1, "Sincroniza tus archivos con la nube de Microsoft. Si no lo usás, podés desactivarlo al inicio.", "nube"),
  app("explorer.exe", "Explorador de Windows", "rojo", 160 * MB, 0.4, 1, "La barra de tareas, el menú Inicio y las carpetas.", "sistema"),
  app("winword.exe", "Microsoft Word", "amarillo", 150 * MB, 0.1, 1, "Procesador de textos. Guardá tu trabajo antes de cerrarlo.", "oficina"),
  app("discord.exe", "Discord", "verde", 140 * MB, 0.3, 4, "Chat y llamadas de voz. Arranca solo con Windows si no lo desactivás.", "comunicacion"),
  app("svchost.exe", "Servicio de Windows", "rojo", 640 * MB, 1.1, 78, "Ejecuta servicios de Windows. Es normal que aparezca muchas veces.", "sistema"),
  app("dwm.exe", "Escritorio de Windows", "rojo", 95 * MB, 1.2, 1, "Dibuja las ventanas y efectos en pantalla.", "sistema"),
];

let arranque: ProgramaInicio[] = [
  inicio("ru|Spotify", "Spotify", "registroUsuario", true, "verde", "Música. No necesita arrancar con Windows."),
  inicio("ru|OneDrive", "OneDrive", "registroUsuario", true, "amarillo", "Sincroniza tus archivos con la nube de Microsoft. Si no lo usás, podés desactivarlo al inicio."),
  inicio("ru|Discord", "Discord", "registroUsuario", true, "verde", "Chat y llamadas de voz. Arranca solo con Windows si no lo desactivás."),
  inicio("re|SecurityHealth", "Ícono de Seguridad de Windows", "registroEquipo", true, "rojo", "El escudito de la barra de tareas."),
  inicio("r32|Adobe Creative Cloud", "Adobe Creative Cloud", "registroEquipo32", true, "verde", "Administra e instala apps de Adobe. No hace falta que arranque con Windows."),
  inicio("cu|Steam.lnk", "Steam", "carpetaUsuario", false, "verde", "Tienda de juegos. Si no estás jugando, podés cerrarlo."),
];

function inicio(id: string, nombre: string, origen: ProgramaInicio["origen"], habilitado: boolean, semaforo: ProgramaInicio["semaforo"], explicacion: string): ProgramaInicio {
  const requiereAdmin = origen !== "registroUsuario" && origen !== "carpetaUsuario";
  return { id, nombre, comando: "", origen, habilitado, requiereAdmin, categoria: "", explicacion, semaforo };
}

let zonas: Zona[] = [
  { id: "temp-usuario", nombre: "Archivos temporales", descripcion: "Lo que los programas dejan mientras trabajan.", medicion: { bytes: 2.4 * GB, archivos: 8312 } },
  { id: "temp-windows", nombre: "Temporales de Windows", descripcion: "Restos de instalaciones y actualizaciones.", medicion: { bytes: 610 * MB, archivos: 402 } },
  { id: "papelera", nombre: "Papelera de reciclaje", descripcion: "Archivos que ya borraste.", medicion: { bytes: 230 * MB, archivos: 37 } },
];

let cpu = 23;
function estado(): EstadoSistema {
  cpu = Math.min(96, Math.max(4, cpu + (Math.random() - 0.5) * 14));
  return { cpu, ramUsada: 6.1 * GB, ramTotal: 8 * GB, discoUsado: 182 * GB, discoTotal: 238 * GB };
}

const esperar = <T>(valor: T, ms = 250) => new Promise<T>((r) => setTimeout(() => r(valor), ms));
const error = (codigo: string, mensaje: string) => Promise.reject({ codigo, mensaje });

export function responder<T>(comando: string, args: Record<string, unknown> = {}): Promise<T> {
  const r = (v: unknown, ms?: number) => esperar(v, ms) as Promise<T>;
  switch (comando) {
    case "estado_sistema":
      return r(estado(), 0);
    case "listar_apps":
      return r(apps);
    case "cerrar_app": {
      const forzado: Cierre = args.forzar ? "forzado" : "amable";
      if (forzado === "forzado") apps = apps.filter((a) => a.id !== args.id);
      return r(forzado);
    }
    case "listar_arranque":
      return r(arranque);
    case "cambiar_arranque": {
      const p = arranque.find((x) => x.id === args.id);
      if (p?.requiereAdmin) return error("requiereAdmin", "Este cambio necesita permisos de administrador.");
      arranque = arranque.map((x) => (x.id === args.id ? { ...x, habilitado: Boolean(args.habilitar) } : x));
      return r(undefined);
    }
    case "zonas_limpieza":
      return r(zonas, 600);
    case "limpiar": {
      const ids = args.ids as string[];
      const elegidas = zonas.filter((z) => ids.includes(z.id));
      const resultado: ResultadoLimpieza = {
        bytesLiberados: elegidas.reduce((s, z) => s + z.medicion.bytes, 0) * 0.97,
        archivosBorrados: elegidas.reduce((s, z) => s + z.medicion.archivos, 0) - 12,
        archivosOmitidos: 12,
      };
      zonas = zonas.map((z) => (ids.includes(z.id) ? { ...z, medicion: { bytes: 0, archivos: 0 } } : z));
      return r(resultado, 1200);
    }
    case "es_admin":
      return r(false, 0);
    case "reiniciar_como_admin":
      return error("noSoportado", "En la vista de demostración no se puede abrir como administrador.");
    default:
      return error("desconocido", `Comando desconocido: ${comando}`);
  }
}

export function escucharEstado(alRecibir: (e: EstadoSistema) => void): () => void {
  const intervalo = setInterval(() => alRecibir(estado()), 2000);
  return () => clearInterval(intervalo);
}
