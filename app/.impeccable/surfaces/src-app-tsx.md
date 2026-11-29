---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# App: Optimizador PC (todas las pantallas)

Mode: Operate. Ventana de escritorio Tauri (WebView2), 860×560 mínimo, 1100×720 típico, claro/oscuro según Windows.

Audience/job: persona que no sabe de computadoras, PC lenta; entender qué consume y sacar lo que sobra sin riesgo. Tareas: ver estado, cerrar una app, desactivar un programa de inicio, limpiar temporales.

Constraints: semáforo siempre con texto + ícono; nada de servicios/registro/RAM mágica; cambios reversibles; copy voseo, calmo.

## Direction contract

seed: 7ddcb598c98d4418e5d18ce5b2e57691 (operate, assigned index 4)

THESIS: la PC se lee como el «detalle de consumo» de una boleta de servicios: renglones con línea de puntos hasta la cifra, y un historial de barras. Rechaza el tablero gamer de medidores y el «Analizar ahora» gigante.

OWN-WORLD: banda lateral petróleo profundo (como el encabezado de la boleta), fondo papel frío ligeramente azulado (no crema), tinta azul-grisácea, cifras tabulares alineadas a una grilla de columnas, renglones con guía punteada, filetes finos. Un solo color saturado (cobalto) reservado para lo que se puede tocar. Verde/ámbar/rojo solo como estado del semáforo. Fuente del sistema (Segoe UI Variable), jerarquía por peso.

STORY: abre, ve en una línea si la PC está tranquila o exigida, ve quién consume más con nombre real, y hace una de tres sugerencias honestas con un clic.

FIRST VIEWPORT: Inicio. Banda lateral con navegación. Arriba «Tu PC ahora» con tres renglones CPU/RAM/Disco (guía punteada, valor y porcentaje) y a la derecha el historial de CPU de 60 s en barras con la actual resaltada. Debajo «Qué podés hacer» (hasta 3 renglones con acción) y «Detalle de consumo» (top 5 apps por RAM).

SIGNATURE: historial de CPU como las barras de «consumo de los últimos meses»: 30 barras, la actual en tinta plena con su valor, eje «hace 1 min … ahora».

RAISES: anatomía de fila fija en todas las listas (mascot catalog); cifras en grilla de columnas (Crouwel); cada dato dicho una sola vez (Saville); jerarquía por peso, pocas medidas de texto (timetable); color de acción solo en lo accionable (warm consumer app, competitive).
