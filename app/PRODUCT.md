# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Personas que usan Windows 10 u 11 para lo cotidiano (navegar, Office, redes, algún juego), **no saben de computadoras** y notan que la PC anda lenta. No saben qué corre en segundo plano ni qué se puede cerrar sin romper nada. Abren la app cuando la PC «se arrastra» o cuando alguien se la recomendó; quieren entender qué pasa y resolverlo en un par de clics.

No es para usuarios avanzados: quien quiere hilos, prioridades o servicios ya tiene Process Explorer.

## Product Purpose
Mostrar en lenguaje simple qué está usando la PC y ayudar a sacar lo que sobra, sin riesgo. Éxito: la persona entiende por qué su PC está lenta y logra desactivar un programa de inicio o liberar espacio en menos de un minuto, sin ayuda y sin miedo.

## Positioning
A diferencia de los «optimizadores» que asustan con «1.284 problemas» y venden limpiezas mágicas, esta app traduce cada proceso a su nombre real con una explicación de una línea, protege lo que es de Windows y hace solo cambios reales y reversibles (los mismos mecanismos que usa el Administrador de tareas).

## Operating Context
- App de escritorio para Windows hecha con Tauri: interfaz web dentro de WebView2, en una ventana propia (mínimo 860×560, normalmente 1100×720). Sin internet, sin cuentas.
- Se usa en sesiones cortas y esporádicas, a veces con la PC exigida: la app misma tiene que ser liviana y responder rápido.
- Sigue el tema claro u oscuro de Windows.

## Capabilities and Constraints
- **Inicio:** resumen del estado (CPU, RAM, disco) y hasta 3 sugerencias concretas.
- **Apps:** apps abiertas agrupadas por programa, de mayor a menor consumo, con semáforo: verde (se puede cerrar), amarillo (depende de si lo usás), rojo (parte de Windows, no se toca). Cerrar pide primero el cierre amable (como la X); forzar es una segunda opción explícita.
- **Inicio de Windows:** programas que arrancan con la PC; activar/desactivar es reversible. Los de «todos los usuarios» necesitan administrador (cartel de UAC).
- **Limpieza:** temporales (solo archivos de más de 24 h) y papelera, mostrando cuánto se libera.
- Fuera de alcance, decidido: servicios de Windows, «limpiador de registro», «liberador de RAM».
- Sin telemetría. Español rioplatense neutro, sin jerga.
- Datos del backend: ver `src/api.ts` (tipos) y el crate `nucleo`.
- Pendiente: nombre definitivo (hoy «Optimizador PC», provisorio, en un solo lugar); cómo estimar el «impacto» de un programa de inicio.

## Brand Commitments
- Nombre provisorio «Optimizador PC».
- Voz: calma, honesta, sin asustar ni vender. Tutea con voseo («podés», «cerrá»). Nunca promete más de lo que hace.

## Evidence on Hand
- Catálogo de procesos conocidos: `nucleo/src/catalogo.json` (nombres y explicaciones reales).
- No hay testimonios, métricas de usuarios ni logo definitivo: no inventarlos.

## Product Principles
1. Hablar claro: nombre real y una línea de explicación antes que datos técnicos.
2. No romper nada: lo de Windows no se puede tocar y todo cambio se puede deshacer.
3. Honestidad: mostrar números reales, nunca alarmas infladas.
4. Liviana: la app no puede consumir lo que ayuda a ahorrar.

## Accessibility & Inclusion
WCAG 2.2 AA estándar para app de escritorio: contraste, foco visible, navegación por teclado, el semáforo nunca depende solo del color (siempre con texto e ícono).
