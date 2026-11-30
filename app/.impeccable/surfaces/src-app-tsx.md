---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# App: Optimizador PC (todas las pantallas)

Mode: Operate. Ventana de escritorio Tauri (WebView2), 860×560 mínimo, 1100×720 típico, claro/oscuro según Windows.

Audience/job: persona que no sabe de computadoras, PC lenta; entender qué consume y sacar lo que sobra sin riesgo. Tareas: ver estado, cerrar una app, desactivar un programa de inicio, limpiar temporales, aplicar ajustes de Windows.

Constraints: semáforo siempre con texto + ícono; nada de servicios/registro/RAM mágica; cambios reversibles; copy voseo, calmo; la app tiene que ser liviana (el fondo animado no puede pesar).

## Direction contract

seed: none (dirección elegida por el usuario el 2026-11-30; reemplaza «Detalle de consumo»)

THESIS: la PC se ve a través de un vidrio: tarjetas esmeriladas, redondeadas, con cifras grandes, sobre un caudal de partículas que fluye más calmo o más vivo según el procesador. Rechaza el tablero gamer (medidores circulares, rojo de alarma, «Analizar ahora» gigante) y la boleta plana anterior.

OWN-WORLD: campo petróleo profundo en oscuro y neblina petróleo clara en claro, con partículas finas; paneles de vidrio (desenfoque 14 px, filete claro de 1 px, brillo interior) con radios 24/16 y controles en píldora. Cobalto solo para lo accionable y el indicador de navegación. Verde/ámbar/rojo solo en el semáforo. Segoe UI Variable; cifras grandes semibold tabulares; jerarquía por peso y escala.

STORY: abre, lee el veredicto en una píldora, ve tres cifras grandes (procesador, memoria, disco) y hace una de las sugerencias con un clic.

FIRST VIEWPORT: Resumen. Riel de vidrio a la izquierda con marca, 5 secciones con texto y un indicador cobalto que se desliza; modo administrador abajo. Arriba «Tu PC ahora» con el veredicto en píldora. Tres tarjetas métricas (cifra 40 px, detalle, cápsula de uso). Debajo, «Uso del procesador» (30 barras cápsula, la actual en tinta plena con su valor) y «Qué podés hacer» (hasta 3 sugerencias con botón). Al final, «Lo que más memoria usa» (5 apps).

SIGNATURE: el fondo respira con la PC: la velocidad del caudal sigue al procesador. Siempre liviano: ≤ 220 partículas, 30 cuadros por segundo, pausa con la ventana oculta y quieto con «reducir movimiento». Movimiento: entrada escalonada de tarjetas una vez, contador de cifras al entrar, indicador del riel que se desliza.

RAISES: tarjetas métricas con la cifra como protagonista y selectores en píldora (glassy dashboard de 21st.dev, elegido por el usuario); una sola anatomía de fila dentro de paneles (de la dirección anterior).
