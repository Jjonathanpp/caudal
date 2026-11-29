---
tipo: requisitos
estado: borrador
creado: 2026-11-16
---

# Requisitos — Optimizador de PC (nombre provisorio)

> [!info] Estado
> Borrador inicial. Todo lo marcado con ❓ está **por decidir**. Cuando algo cambie, actualizar esta nota y anotar el motivo en [[03 - Decisiones técnicas]].

## 1. El problema

Mucha gente usa Windows sin saber qué está corriendo en su PC. Programas que arrancan solos (OneDrive, Teams, launchers de juegos, actualizadores) y apps que quedan abiertas en segundo plano consumen RAM, CPU y disco. La PC se pone lenta y la persona no sabe por qué ni qué puede cerrar sin romper nada.

El Administrador de tareas ya muestra esa información, pero:
- usa nombres técnicos (`msedgewebview2.exe`, `RuntimeBroker.exe`),
- no dice qué es cada cosa ni si se puede cerrar,
- no explica qué conviene desactivar al inicio.

## 2. Para quién es

**Usuario principal:** una persona que usa la PC para lo cotidiano (navegar, Office, redes, algún juego), con Windows 10 u 11, que **no sabe de computadoras** y nota que la PC anda lenta.

Lo que **no** es: una herramienta para usuarios avanzados. Si alguien quiere ver hilos, prioridades o servicios, ya tiene Process Explorer.

## 3. Lo que prometo (la promesa del producto)

> **Te muestro, en criollo, qué está usando tu PC y te ayudo a sacar lo que sobra, sin riesgo de romper nada.**

Concretamente, la app se compromete a:

1. **Hablar claro.** Cada programa aparece con su nombre real («Google Chrome», no `chrome.exe ×32`) y una explicación de una línea.
2. **No romper nada.** Nunca deja cerrar ni desactivar algo crítico del sistema. Todo cambio se puede deshacer.
3. **Ser liviana.** Instalador de menos de 10 MB; no consume más de lo que ayuda a ahorrar.
4. **No molestar.** Sin publicidad, sin «tu PC tiene 1.284 problemas», sin asustar para vender.
5. **Ser honesta.** No ofrecer «limpiar el registro» ni «liberar RAM» mágico: solo acciones que tienen un efecto real.

## 4. Alcance

### Entra en la primera versión (MVP)
- Ver el uso de CPU, RAM y disco en vivo.
- Ver qué apps están consumiendo más, agrupadas y con nombre entendible.
- Saber si cada app es segura de cerrar (semáforo).
- Cerrar una app que consume mucho.
- Ver y desactivar los programas que arrancan con Windows, de forma reversible.
- Limpiar archivos temporales y vaciar la papelera mostrando cuánto espacio se libera.
- Instalador descargable.

### Entra en la segunda tanda (decidido el 2026-11-29, ver [[04 - Investigación Windows 11]])
- Pantalla de **ajustes de Windows**: IA (Copilot, Recall, Paint), procesos de fondo (Widgets, Edge, grabación de juegos), datos y publicidad (telemetría al mínimo permitido, ID de publicidad, sugerencias, Optimización de entrega). Todo con respaldo y «Deshacer».
- **Modo administrador** a pedido, explicado.
- Explicar por qué no se puede cerrar cada proceso protegido.
- Servicio de telemetría **DiagTrack** como opción avanzada (deshabilitar, nunca borrar).

### Queda para después
- Analizador de disco (qué carpetas ocupan más, archivos grandes y duplicados).
- Limpieza de caché de navegadores.
- Actualizaciones automáticas.
- Publicación en Microsoft Store.
- Idioma inglés.

### No entra (decidido)
- Desactivar o modificar **servicios** de Windows: demasiado riesgo para el usuario objetivo. **Única excepción:** DiagTrack, como opción avanzada (ver arriba).
- «Limpiador de registro»: no mejora el rendimiento y puede romper cosas.
- «Liberador de RAM»: Windows ya administra la memoria; vaciarla a la fuerza empeora el rendimiento.
- Versión para Linux o macOS.

## 5. Requisitos funcionales

| ID | Requisito | Prioridad |
|---|---|---|
| RF-01 | La app muestra el uso total de CPU, RAM y disco, actualizado cada 2 segundos. | Must |
| RF-02 | La app lista las aplicaciones abiertas **agrupando** los procesos de una misma app y sumando su consumo. | Must |
| RF-03 | Cada app se muestra con nombre amigable, ícono, fabricante y una descripción corta (catálogo propio, o la descripción del `.exe` si no está en el catálogo). | Must |
| RF-04 | Cada app tiene una clasificación de seguridad: 🟢 se puede cerrar o desactivar, 🟡 depende de si la usás, 🔴 es del sistema y no se toca. | Must |
| RF-05 | El usuario puede cerrar una app 🟢 o 🟡 con confirmación. Las 🔴 no se pueden cerrar desde la app. | Must |
| RF-06 | La app lista los programas que arrancan con Windows (claves `Run` de HKCU y HKLM, y carpeta *Inicio*) con su impacto estimado. | Must |
| RF-07 | El usuario puede desactivar y volver a activar un programa de arranque. Se usa el mismo mecanismo que el Administrador de tareas (`StartupApproved`), así que el cambio también se ve y se revierte desde Windows. | Must |
| RF-08 | La app calcula cuánto ocupan los temporales (`%TEMP%`, `C:\Windows\Temp`) y la papelera, y permite borrarlos mostrando el espacio liberado. Los archivos en uso se saltean sin error. | Must |
| RF-09 | Una pantalla de inicio resume el estado de la PC en lenguaje simple y sugiere hasta 3 acciones («Desactivá Spotify al inicio: ahorrás ~150 MB de RAM»). | Should |
| RF-10 | Historial de cambios hechos por la app, con botón «Deshacer». | Should |
| RF-11 | Analizador de disco: carpetas más pesadas y archivos grandes. | Could |
| RF-12 | Limpieza de caché de navegadores (Chrome, Edge, Firefox) con el navegador cerrado. | Could |

## 6. Requisitos no funcionales

| ID | Requisito |
|---|---|
| RNF-01 | **Peso:** instalador de menos de 10 MB y app instalada de menos de 25 MB. |
| RNF-02 | **Consumo propio:** menos de 80 MB de RAM y menos de 1 % de CPU en reposo. El monitoreo se pausa con la ventana minimizada. |
| RNF-03 | **Compatibilidad:** Windows 10 (22H2) y Windows 11, de 64 bits. |
| RNF-04 | **Permisos:** arranca sin administrador. Pide elevación (UAC) solo para las acciones que la necesitan y explica por qué. |
| RNF-05 | **Seguridad:** lista de procesos protegidos imposible de cerrar desde la app; ninguna acción irreversible sin confirmación. |
| RNF-06 | **Usabilidad:** una persona sin conocimientos técnicos puede desactivar un programa de inicio en menos de 1 minuto sin ayuda. Textos en español rioplatense neutro, sin jerga. |
| RNF-07 | **Privacidad:** la app no manda datos a ningún lado. Sin telemetría en el MVP. |
| RNF-08 | **Interfaz:** tema claro y oscuro (sigue al de Windows), responde rápido (menos de 1 s para abrir cada pantalla). |

## 7. Restricciones

- Lo desarrollo solo, en Linux. Las pruebas de verdad se hacen en una VM con Windows 11, y la compilación para Windows en GitHub Actions.
- Presupuesto: $0 para el MVP (sin certificado de firma pago).
- Stack decidido: ver [[03 - Decisiones técnicas]].

## 8. Cómo sé que el MVP está terminado

- [ ] Se instala con un `setup.exe` bajado de GitHub Releases en una Windows 11 limpia.
- [ ] Cumple RF-01 a RF-08.
- [ ] Cumple RNF-01, RNF-02 y RNF-05 (medidos y anotados).
- [ ] Alguien de mi familia que no sabe de computadoras la usa sin que le explique nada y logra desactivar un programa de inicio.

## 9. Pendientes por decidir ❓

- [ ] Nombre del proyecto (y del repo).
- [x] ¿Repo público u privado? → Público: `Jjonathanpp/rust-optimazer` (2026-11-29).
- [x] ¿React o Svelte para el frontend? → React (2026-11-29, ver D-02).
- [ ] Licencia del repo.
- [ ] ¿Cómo estimo el «impacto» de un programa de arranque (RF-06)?
