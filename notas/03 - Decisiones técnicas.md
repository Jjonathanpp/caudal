---
tipo: decisiones
creado: 2026-11-16
---

# Decisiones técnicas

Cada decisión con **qué**, **por qué** y **qué descarté**. Si una decisión cambia, no se borra: se marca como reemplazada y se agrega la nueva.

## D-01 · Tauri 2 + Rust para el backend (2026-11-16)
- **Por qué:** acceso directo a la API de Windows, un binario chico (instalador de ~3 a 6 MB), poco consumo y seguridad de memoria. Rust además es lo que quiero aprender.
- **Descarté:** Electron (más de 80 MB, mucho consumo de RAM, contradice la promesa de ser liviana) y C# con WinUI 3 (más fácil en Windows, pero no es lo que quiero aprender).

## D-02 · Frontend web sobre WebView2 (2026-11-16)
- **Por qué:** con HTML/CSS se puede hacer una interfaz linda más rápido que con las GUI nativas de Rust (egui, Slint). WebView2 ya viene en Windows 10 actualizado y en Windows 11.
- **Decidido (2026-11-29):** React + TypeScript + Tailwind v4 + íconos `lucide-react`. Sin shadcn/ui ni Recharts: los componentes y el gráfico de barras son propios y chicos (el JS pesa ~80 KB comprimido).

## D-03 · Crates de Rust (2026-11-16)
| Crate | Para qué |
|---|---|
| `sysinfo` 0.40 | CPU, RAM, disco y procesos |
| `windows` 0.62 | Descripción de los `.exe`, cierre amable (WM_CLOSE), papelera, elevación |
| `winreg` 0.56 | Leer y escribir el registro (arranque) |
| `serde` / `serde_json` | Catálogo y comunicación con el frontend |
| `thiserror` | Errores con mensaje para la persona |

`walkdir` al final no hizo falta: el recorrido de carpetas es propio, con `std`, y no sigue enlaces (así nunca se sale de la carpeta que se limpia).

## D-04 · Desarrollo en Linux, compilación en la nube (2026-11-16)
- **Por qué:** la compilación cruzada de Tauri hacia Windows es experimental. GitHub Actions con `windows-latest` es gratis para repos públicos y ya lo usé en Finza.
- Las pruebas reales se hacen en una VM con Windows 11.

## D-05 · Cambios reversibles con mecanismos nativos (2026-11-16)
- Los programas de arranque se desactivan con `StartupApproved`, como lo hace el Administrador de tareas. No se borran entradas del registro.
- No se tocan servicios ni se «limpia el registro» (ver la sección *No entra* en [[01 - Requisitos]]).

## D-06 · Sin administrador por defecto (2026-11-16)
- El manifiesto pide `asInvoker`. La elevación con UAC se pide solo para acciones puntuales.
- **Descarté:** `requireAdministrator`, porque el cartel de UAC en cada apertura asusta al usuario objetivo.

## D-07 · Distribución (2026-11-16)
- MVP: instalador NSIS en GitHub Releases y una landing en GitHub Pages.
- Riesgo conocido: sin firma, Windows muestra SmartScreen («Windows protegió su PC»). Para más adelante: Microsoft Store o SignPath (si es open source).

## D-08 · Núcleo separado de Tauri, y Windows solo en un borde (2026-11-29)
- `app/nucleo` tiene toda la lógica; `app/src-tauri` solo expone comandos. Así el núcleo se testea sin ventana.
- `nucleo/src/win/` es la única puerta a la API de Windows: `real.rs` en Windows y `simulado.rs` en Linux (no toca nada). El resto del código no sabe en qué sistema corre.
- Se chequea desde Linux con `cargo clippy --target x86_64-pc-windows-gnu`.

## D-09 · Errores con código estable (2026-11-29)
- Los errores llegan al frontend como `{ codigo, mensaje }`. El mensaje está pensado para la persona; el código lo usa la interfaz (por ejemplo, `requiereAdmin` → botón «Abrir como administrador») sin comparar textos.

## D-10 · Cerrar apps: primero amable, forzar es explícito (2026-11-29)
- Cerrar manda WM_CLOSE a las ventanas, como tocar la X: si hay algo sin guardar, la propia app pregunta. Forzar es un segundo botón que avisa que se pierde lo no guardado.
- **Descarté:** esperar 3 s y forzar solo, porque en Word con un documento abierto se perdía el trabajo.

## D-11 · Limpieza segura (2026-11-29)
- Solo archivos de más de 24 h; no sigue enlaces; la carpeta raíz no se borra; borrar dos veces da el mismo resultado.
- Fuera de Windows no hay zonas: nunca se borra nada de la PC donde se desarrolla.

## D-12 · Dirección visual «Detalle de consumo» (2026-11-29)
- Elegida por mí entre cuatro opciones (con la skill impeccable): la PC se lee como el detalle de consumo de una boleta: renglones con guía punteada hasta la cifra, banda lateral petróleo, fondo papel frío, un solo color fuerte (cobalto) para lo que se toca, y el historial de CPU como las barras de «consumo de los últimos meses».
- El contrato está en `app/.impeccable/surfaces/src-app-tsx.md` y la información del producto, en `app/PRODUCT.md`.

## D-13 · Ramas y PR, nunca directo a `main` (2026-11-29)
- Todo entra por PR con el CI en verde.

## D-14 · Ajustes de Windows como datos, con respaldo (2026-11-29)
- Cada ajuste es una entrada de `ajustes.json` (como el catálogo de procesos): qué valores del registro cambia, o qué app desinstala.
- Antes de cambiar un valor se guarda el original en un respaldo (`respaldo-ajustes.json` en la carpeta de datos de la app). «Deshacer» lo deja como estaba, incluso si el valor no existía. Aplicar dos veces da lo mismo, y si se corta a la mitad, repetir lo termina.
- La app lee el registro para mostrar el estado real: si una actualización de Windows lo revierte, se ve.

## D-15 · Administrador a pedido (2026-11-29, confirma D-06)
- La app abre sin el cartel de Windows. Lo que es solo de mi usuario funciona siempre; lo que cambia toda la PC muestra un candado y «Activar modo administrador», con una explicación de por qué Windows pide permiso.

## D-16 · No «liberar RAM» (2026-11-29)
- No se vacía la memoria ni la lista de espera: es caché y vaciarla hace todo más lento (ver [[04 - Investigación Windows 11]]). Se baja la RAM cerrando lo que sobra (Widgets, Edge en segundo plano, Copilot, apps al inicio).
