// Datos de ejemplo para ver la interfaz en un navegador. No son de ninguna PC
// real: la interfaz lo avisa con una franja de «Vista de demostración».

import type {
  Ajuste,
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
  return { id, nombre, exe: id, ruta: null, categoria, explicacion, siSeCierra: SI_SE_CIERRA[id] ?? null, semaforo, procesos, cpu, ram, identidad: id };
}

const SI_SE_CIERRA: Record<string, string> = {
  "msmpeng.exe": "La PC queda sin antivirus.",
  "explorer.exe": "Desaparecen la barra de tareas, el menú Inicio y el escritorio.",
  "svchost.exe": "Pueden dejar de andar internet, el sonido, la impresora o las actualizaciones, según el servicio.",
  "dwm.exe": "La pantalla parpadea y queda en negro hasta que Windows lo vuelve a abrir.",
};

const TELEFONO = "microsoft.yourphone_8wekyb3d8bbwe";

let apps: App[] = [
  app("chrome.exe", "Google Chrome", "verde", 1.9 * GB, 6.2, 24, "Navegador web. Cada pestaña suma memoria: cerrá las que no uses.", "navegador"),
  app("ms-teams.exe", "Microsoft Teams", "verde", 820 * MB, 1.4, 6, "Videollamadas y chat. Usa bastante memoria aunque no lo estés usando.", "comunicacion"),
  app("msmpeng.exe", "Antivirus de Windows", "rojo", 310 * MB, 0.8, 1, "Microsoft Defender protegiendo la PC. A veces usa mucho disco mientras analiza: es normal.", "seguridad"),
  app("spotify.exe", "Spotify", "verde", 290 * MB, 0.6, 5, "Música. No necesita arrancar con Windows.", "multimedia"),
  app("onedrive.exe", "OneDrive", "amarillo", 180 * MB, 0.2, 1, "Sincroniza tus archivos con la nube de Microsoft. Si no lo usás, podés desactivarlo al inicio.", "nube"),
  app("explorer.exe", "Explorador de Windows", "rojo", 160 * MB, 0.4, 1, "La barra de tareas, el menú Inicio y las carpetas.", "sistema"),
  app("winword.exe", "Microsoft Word", "amarillo", 150 * MB, 0.1, 1, "Procesador de textos. Guardá tu trabajo antes de cerrarlo.", "oficina"),
  app("discord.exe", "Discord", "verde", 140 * MB, 0.3, 4, "Chat y llamadas de voz. Arranca solo con Windows si no lo desactivás.", "comunicacion"),
  {
    ...app("phoneexperiencehost.exe", "Vincular a tu teléfono", "verde", 120 * MB, 0.5, 2, "Conecta tu celular con la PC. Si no lo usás, podés cerrarlo.", "comunicacion"),
    identidad: TELEFONO,
  },
  app("svchost.exe", "Servicio de Windows", "rojo", 640 * MB, 1.1, 78, "Ejecuta servicios de Windows. Es normal que aparezca muchas veces.", "sistema"),
  app("dwm.exe", "Escritorio de Windows", "rojo", 95 * MB, 1.2, 1, "Dibuja las ventanas y efectos en pantalla.", "sistema"),
];

let arranque: ProgramaInicio[] = [
  inicio("ru|Spotify", "Spotify", "registroUsuario", true, "verde", "Música. No necesita arrancar con Windows.", "spotify.exe"),
  inicio("ru|OneDrive", "OneDrive", "registroUsuario", true, "amarillo", "Sincroniza tus archivos con la nube de Microsoft. Si no lo usás, podés desactivarlo al inicio.", "onedrive.exe"),
  inicio("ru|Discord", "Discord", "registroUsuario", true, "verde", "Chat y llamadas de voz. Arranca solo con Windows si no lo desactivás.", "discord.exe"),
  inicio("ta|Microsoft.YourPhone_8wekyb3d8bbwe\\PhoneLinkStartup", "Vincular a tu teléfono", "tareaDeApp", true, "verde", "Conecta tu celular con la PC. Si no lo usás, no hace falta que arranque.", TELEFONO),
  inicio("re|SecurityHealth", "Ícono de Seguridad de Windows", "registroEquipo", true, "rojo", "El escudito de la barra de tareas.", "securityhealthsystray.exe"),
  inicio("r32|Adobe Creative Cloud", "Adobe Creative Cloud", "registroEquipo32", true, "verde", "Administra e instala apps de Adobe. No hace falta que arranque con Windows."),
  inicio("cu|Steam.lnk", "Steam", "carpetaUsuario", false, "verde", "Tienda de juegos. Si no estás jugando, podés cerrarlo."),
];

function inicio(id: string, nombre: string, origen: ProgramaInicio["origen"], habilitado: boolean, semaforo: ProgramaInicio["semaforo"], explicacion: string, identidad: string | null = null): ProgramaInicio {
  const requiereAdmin = !["registroUsuario", "carpetaUsuario", "tareaDeApp"].includes(origen);
  return { id, nombre, comando: "", origen, habilitado, requiereAdmin, categoria: "", explicacion, semaforo, identidad };
}

let zonas: Zona[] = [
  { id: "temp-usuario", nombre: "Archivos temporales", descripcion: "Lo que los programas dejan mientras trabajan.", medicion: { bytes: 2.4 * GB, archivos: 8312 } },
  { id: "temp-windows", nombre: "Temporales de Windows", descripcion: "Restos de instalaciones y actualizaciones.", medicion: { bytes: 610 * MB, archivos: 402 } },
  { id: "papelera", nombre: "Papelera de reciclaje", descripcion: "Archivos que ya borraste.", medicion: { bytes: 230 * MB, archivos: 37 } },
];

function ajuste(id: string, categoria: Ajuste["categoria"], nombre: string, explicacion: string, extra: Partial<Ajuste> = {}): Ajuste {
  return { id, categoria, nombre, explicacion, nota: null, riesgo: "verde", mejora: "Privacidad", tipo: "registro", requiereAdmin: true, estado: "noAplicado", ...extra };
}

let ajustes: Ajuste[] = [
  ajuste("copilot", "ia", "Desinstalar Copilot", "La app de Copilot puede arrancar sola y quedarse abierta. Si no la usás, desinstalala: la podés volver a instalar cuando quieras desde la Microsoft Store.", { tipo: "app", requiereAdmin: false, mejora: "Memoria", nota: "Windows a veces la reinstala con una actualización. Si vuelve, la vas a ver acá de nuevo." }),
  ajuste("recall", "ia", "Que Windows no guarde capturas de tu pantalla (Recall)", "Recall saca capturas de lo que hacés para que la IA lo busque después. Solo existe en las PC «Copilot+»: si la tuya no es una, este ajuste no cambia nada.", { requiereAdmin: false }),
  ajuste("paint-ia", "ia", "Paint sin inteligencia artificial", "Apaga Cocreator, el relleno generativo y Image Creator, que mandan tus dibujos a la nube. Paint sigue funcionando como siempre."),
  ajuste("widgets", "fondo", "Apagar los Widgets", "Las noticias y el clima del costado de la barra de tareas. Quedan funcionando todo el tiempo, aunque no los mires.", { mejora: "Memoria", nota: "Se nota después de cerrar sesión o reiniciar." }),
  ajuste("edge-fondo", "fondo", "Que Edge no quede abierto de fondo", "Edge arranca con Windows «por si acaso» y sigue abierto aunque lo cierres. Con esto se cierra de verdad. A cambio, tarda un poco más en abrir.", { mejora: "Memoria" }),
  ajuste("grabacion-juegos", "fondo", "Apagar la grabación de juegos de fondo", "La Xbox Game Bar puede grabar en segundo plano mientras jugás. Si no grabás tus partidas, apagarla libera recursos al jugar.", { mejora: "Juegos" }),
  ajuste("apps-fondo", "fondo", "Que las apps de la Tienda no trabajen de fondo", "Las apps de la Microsoft Store dejan de funcionar cuando no las estás usando. Ojo: algunas, como WhatsApp o Teams de la Tienda, pueden dejar de avisarte los mensajes nuevos.", { riesgo: "amarillo", mejora: "Memoria" }),
  ajuste("telemetria", "datos", "Datos de diagnóstico al mínimo", "Windows le manda datos de uso a Microsoft. Esto los baja al mínimo que permite tu versión («Obligatorio»). En Windows Home y Pro no se pueden apagar del todo."),
  ajuste("id-publicidad", "datos", "Apagar el ID de publicidad", "Es un número que identifica tu PC para que las apps te muestren anuncios a tu medida.", { requiereAdmin: false, estado: "aplicado" }),
  ajuste("sugerencias", "datos", "Sin anuncios ni «sugerencias» de Windows", "Apaga las sugerencias del menú Inicio, de la pantalla de bloqueo y de la Configuración, y evita que Windows instale por su cuenta apps que promociona.", { requiereAdmin: false, estado: "parcial" }),
  ajuste("entrega-compartida", "datos", "Que Windows no use tu internet para otras PC", "Windows puede usar tu conexión para pasarles actualizaciones a otras computadoras por internet. Con esto solo descarga lo tuyo, y las actualizaciones te siguen llegando normal.", { mejora: "Internet" }),
  ajuste("diagtrack", "avanzado", "Deshabilitar el servicio de telemetría (DiagTrack)", "Es el servicio que junta y envía los datos de diagnóstico. Deshabilitarlo ayuda poco al rendimiento y Windows igual manda lo esencial. No se borra: se puede volver a habilitar.", { riesgo: "amarillo", nota: "Se aplica al reiniciar la PC." }),
];

function cambiarAjuste(id: unknown, aplicar: boolean): Promise<never> | null {
  const a = ajustes.find((x) => x.id === id);
  if (a?.requiereAdmin) return error("requiereAdmin", "Este cambio necesita permisos de administrador.");
  ajustes = ajustes.map((x) => (x.id === id ? { ...x, estado: aplicar ? "aplicado" : "noAplicado" } : x));
  return null;
}

/** Un minuto de lecturas del procesador para que el historial no arranque vacío. */
export function historialDeEjemplo(): number[] {
  return [18, 22, 19, 25, 31, 28, 24, 20, 17, 21, 26, 34, 41, 38, 30, 27, 23, 19, 16, 18, 22, 29, 35, 32, 27, 24, 21, 19, 22, 23];
}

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
    case "listar_ajustes":
      return r(ajustes, 400);
    case "aplicar_ajuste":
      return (cambiarAjuste(args.id, true) as Promise<T> | null) ?? r(undefined, 500);
    case "deshacer_ajuste":
      return (cambiarAjuste(args.id, false) as Promise<T> | null) ?? r(undefined, 500);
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
