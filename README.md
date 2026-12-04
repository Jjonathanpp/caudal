<div align="center">

<img src="app/src-tauri/icons/caudal.svg" width="96" alt="Ícono de Caudal" />

# Caudal

**Mirá qué está usando tu PC con Windows y sacá lo que sobra, sin miedo a romper nada.**

[![CI](https://github.com/Jjonathanpp/caudal/actions/workflows/ci.yml/badge.svg)](https://github.com/Jjonathanpp/caudal/actions/workflows/ci.yml)
[![Versión](https://img.shields.io/github/v/release/Jjonathanpp/caudal?label=versi%C3%B3n&color=1f5b6a)](https://github.com/Jjonathanpp/caudal/releases/latest)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-1f5b6a)](LICENSE)
![Windows 10 y 11](https://img.shields.io/badge/Windows-10%20%7C%2011-0b2a36)
![Rust](https://img.shields.io/badge/Rust-núcleo-b7410e?logo=rust&logoColor=white)
![Tauri 2](https://img.shields.io/badge/Tauri-2-24c8db?logo=tauri&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)

<a href="https://github.com/Jjonathanpp/caudal/releases/latest"><img src="https://img.shields.io/badge/Descargar_para_Windows-instalador_.exe-1f5b6a?style=for-the-badge" alt="Descargar para Windows" height="40" /></a>

**Español** · [English](README.en.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/capturas/resumen-oscuro.png" />
  <img src="docs/capturas/resumen-claro.png" width="820" alt="Pantalla Resumen de Caudal: procesador, memoria y disco, historial del procesador y tres sugerencias" />
</picture>

<sub>Pantalla Resumen con datos de ejemplo. Sigue el tema claro u oscuro de Windows.</sub>

</div>

---

## Contenido

- [Por qué existe](#por-qué-existe)
- [Qué hace](#qué-hace)
- [Lo que no hace, a propósito](#lo-que-no-hace-a-propósito)
- [Garantías](#garantías)
- [Capturas](#capturas)
- [Instalación](#instalación)
- [Cómo funciona](#cómo-funciona)
- [Compilar desde el código](#compilar-desde-el-código)
- [Calidad y CI](#calidad-y-ci)
- [Hoja de ruta](#hoja-de-ruta)
- [Licencia](#licencia)

## Por qué existe

La mayoría de los «optimizadores» asustan con «1.284 problemas encontrados» y venden limpiezas que no mejoran nada. Caudal es para quien no sabe de computadoras. Le traduce cada proceso a un nombre que entiende, le explica qué hace y le dice con un semáforo qué se puede tocar. Todo lo que cambia se puede deshacer.

## Qué hace

| Pantalla | Qué resuelve |
|---|---|
| **Resumen** | Si la PC está tranquila o exigida, en una línea. Procesador, memoria y disco en vivo, el último minuto del procesador y hasta tres sugerencias concretas. |
| **Apps abiertas** | Las apps agrupadas por programa: los 30 procesos de Chrome son una sola fila. Cada una tiene su nombre real, una explicación y un semáforo: 🟢 se puede cerrar, 🟡 depende de vos, 🔴 es de Windows y no se toca. Cerrar primero lo pide «amablemente», como tocar la X. Si la app arranca con Windows, lo dice y ofrece «Cerrar y que no vuelva». |
| **Al prender la PC** | Los programas que arrancan con Windows, incluidas las apps de la Microsoft Store (como Vincular a tu teléfono). Se desactivan igual que desde el Administrador de tareas: no se borra nada y se ve también desde Windows. |
| **Limpieza** | Archivos temporales de más de un día y la papelera, mostrando antes cuánto espacio se libera. |
| **Ajustes de Windows** | Apagar lo que Windows hace de fondo: Copilot, Recall, Widgets, Edge en segundo plano, grabación de juegos, telemetría, ID de publicidad, sugerencias y Optimización de entrega. Cada ajuste explica qué cambia y muestra su estado real. |

## Lo que no hace, a propósito

| Promesa común | Por qué Caudal no la hace |
|---|---|
| «Liberar RAM» | Vaciar la memoria en espera obliga a Windows a releer todo del disco. Que haya poca RAM libre no es un problema: es caché. |
| «Limpiar el registro» | No mejora el rendimiento y puede romper programas. |
| Desactivar servicios, Defender o el indexador | Deja la PC expuesta o rompe la búsqueda. La única excepción es DiagTrack (telemetría), como opción avanzada que se deshabilita y nunca se borra. |

## Garantías

- **Todo es reversible.** Antes de tocar un valor del registro, Caudal guarda el original. «Deshacer» lo deja como estaba, y si el valor no existía, lo borra.
- **«Listo» significa que quedó hecho.** Después de escribir, Caudal relee el registro. Si Windows o una directiva de la PC no tomó el cambio, lo dice.
- **Lo de Windows no se toca.** Los procesos del sistema están en rojo y la app no deja cerrarlos. A cambio, explica qué dejaría de funcionar.
- **La limpieza es conservadora.** Borra solo archivos con más de 24 horas, saltea los que están en uso y nunca sigue enlaces ni junctions hacia otras carpetas.
- **Permisos de administrador solo a pedido.** Lo que es de tu usuario funciona sin permisos. Lo que cambia toda la PC explica por qué los necesita, y la app se vuelve a abrir como administrador solo si vos lo pedís.
- **Sin telemetría.** La única conexión es al abrirse: le pregunta a GitHub si hay una versión nueva. No manda ningún dato de tu PC.

## Capturas

<table>
  <tr>
    <td><img src="docs/capturas/apps-oscuro.png" alt="Apps abiertas agrupadas por programa, con semáforo" /></td>
    <td><img src="docs/capturas/arranque-oscuro.png" alt="Programas que arrancan con Windows" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Apps abiertas</sub></td>
    <td align="center"><sub>Al prender la PC</sub></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/limpieza-oscuro.png" alt="Limpieza de temporales y papelera" /></td>
    <td><img src="docs/capturas/ajustes-oscuro.png" alt="Ajustes de Windows con su estado y el aviso de modo administrador" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Limpieza</sub></td>
    <td align="center"><sub>Ajustes de Windows</sub></td>
  </tr>
</table>

## Instalación

1. Descargá el instalador `.exe` del [último release](https://github.com/Jjonathanpp/caudal/releases/latest).
2. Abrilo. Windows pide permiso porque Caudal se instala en `Program Files`.
3. Si aparece **«Windows protegió su PC»**, es porque el instalador todavía no está firmado: tocá **Más información → Ejecutar de todas formas**.

**Requisitos:** Windows 10 u 11 de 64 bits, con WebView2 (ya viene en Windows 11 y en Windows 10 actualizado).

**Para desinstalar:** desde Configuración → Aplicaciones. Los ajustes que aplicaste quedan como están: si querés volver atrás, usá «Deshacer» antes de desinstalar.

## Cómo funciona

Caudal es una app de escritorio con [Tauri 2](https://tauri.app). La interfaz es React y corre en el WebView2 de Windows. Toda la lógica está en un crate de Rust (`nucleo`) que no sabe nada de la interfaz. Las dos partes se hablan dentro del mismo proceso, sin red.

```mermaid
flowchart LR
  subgraph UI["Interfaz · React + TypeScript"]
    PANT["pantallas/"] --> DOM["dominio/<br/>lógica pura con tests"]
    PANT --> API["api.ts<br/>única puerta al backend"]
  end
  API -- "invoke() y eventos" --> CMD["src-tauri<br/>comandos delgados"]
  subgraph NUC["nucleo · Rust"]
    LOG["procesos · arranque · limpieza · ajustes<br/>decide qué hacer: puro y testeado"] --> WIN["win/<br/>única puerta a Windows"]
  end
  CMD --> LOG
  WIN --> REG[("Registro")]
  WIN --> SO[("Procesos, ventanas, papelera")]
```

**Las reglas que sostienen el diseño:**

- **Dos puertas.** La interfaz habla con el backend solo por `api.ts`, y el núcleo habla con Windows solo por `win/`. En un navegador común, `api.ts` usa datos de ejemplo, y así se diseña la interfaz sin Windows. En Linux, `win/` compila una versión simulada que no toca nada.
- **Decidir está separado de hacer.** Funciones puras deciden qué escribir, como `planear_aplicar` o `valor_aprobado`. Reciben por parámetro la función que lee el sistema, así que se prueban con un registro falso. Solo `win/` escribe de verdad.
- **Los catálogos son datos.** Qué es cada proceso (`catalogo.json`) y qué hace cada ajuste (`ajustes.json`) son JSON que se meten en el binario al compilar. Un ajuste nuevo del registro es una entrada más, sin código.
- **Los errores viajan tipados.** El `enum Error` de Rust llega a la interfaz como `{ codigo, mensaje }`, y la pantalla decide qué ofrecer según el código, por ejemplo «Activar modo administrador».

Qué pasa al tocar un ajuste:

```mermaid
sequenceDiagram
  actor P as Persona
  participant UI as Pantalla Ajustes
  participant N as nucleo::ajustes
  participant W as win (registro)
  P->>UI: toca el interruptor
  UI->>N: aplicar_ajuste("recall")
  N->>N: ¿existe? ¿necesita admin?
  N->>W: lee los valores actuales
  N->>N: planear_aplicar (puro): qué escribir y qué respaldar
  N->>N: guarda el respaldo (archivo temporal y renombre)
  N->>W: escribe
  N->>W: relee para confirmar
  N-->>UI: Ok, o NoSeAplico / RequiereAdmin
  UI-->>P: el resultado, debajo del mismo ajuste
```

### Tecnologías

| Capa | Qué se usa |
|---|---|
| Núcleo | Rust 2024 · `sysinfo` (CPU, RAM, disco, procesos) · `winreg` (registro) · `windows` (API de Win32) · `serde` · `thiserror` |
| App de escritorio | Tauri 2, con los permisos justos (`core:default`, buscar actualizaciones y reiniciarse) y CSP solo local · instalador NSIS · actualizaciones firmadas |
| Interfaz | React 19 · TypeScript · Tailwind CSS 4 · `lucide-react`. Sin librerías de componentes: el JS pesa 86 KB comprimido |
| Calidad | `cargo test` · `clippy -D warnings` · `rustfmt` · Vitest · GitHub Actions en Ubuntu y Windows · Dependabot |

### Estructura del repo

```
app/
├── nucleo/           Lógica en Rust, sin interfaz
│   └── src/
│       ├── ajustes.rs + ajustes.json     catálogo de ajustes, respaldo, aplicar y deshacer
│       ├── arranque.rs                   programas de inicio (Run y StartupApproved)
│       ├── limpieza.rs                   temporales y papelera
│       ├── procesos.rs + catalogo.*      procesos → apps con nombre y semáforo
│       ├── sistema.rs                    CPU, RAM y disco con sysinfo
│       └── win/                          real.rs (Windows) · simulado.rs (otros sistemas)
├── src-tauri/        Comandos de Tauri y el monitor que emite el estado cada 2 s
└── src/              Interfaz
    ├── dominio/      lógica pura con tests (sugerencias, formato, errores, partículas)
    ├── pantallas/    las cinco pantallas
    ├── componentes/  piezas compartidas
    └── api.ts        única puerta al backend (demo.ts en el navegador)
scripts/              verificar.sh (el CI en local) · capturas.sh
```

## Compilar desde el código

Necesitás [Rust](https://rustup.rs) y Node 22. En Linux, además, las [dependencias de Tauri](https://tauri.app/start/prerequisites/#linux).

```bash
cd app
npm install
npm run dev           # solo la interfaz, en el navegador, con datos de ejemplo
npm run tauri dev     # la app de verdad
npm run tauri build   # en Windows: el instalador, en target/release/bundle/nsis/
```

En Linux, la app compila y muestra procesos reales, pero arranque, limpieza y ajustes quedan vacíos: son de Windows.

## Calidad y CI

- **Tests:** 51 en el núcleo y 48 en la interfaz, más los que corren solo en Windows contra el registro y la API reales (desactivar un programa de inicio, aplicar y deshacer un ajuste). La lógica se escribe con TDD: primero el test que falla.
- **CI** ([`ci.yml`](.github/workflows/ci.yml)), en cada push y en cuatro jobs en paralelo:
  1. la interfaz: tipos, tests y build;
  2. el núcleo en **Ubuntu y Windows**: formato, clippy y tests;
  3. clippy de toda la app en Windows;
  4. el instalador en Windows, sin LTO para que tarde menos, que queda como artefacto descargable. El caché de Rust se guarda solo en `main`.
- **Release** ([`release.yml`](.github/workflows/release.yml)): un tag `vX.Y.Z` (igual a la versión de `app/package.json`) arma el instalador, firma la actualización y crea el release en borrador. Cuando se publica, las apps ya instaladas ofrecen «Actualizar» solas.
- **En local:** `npm run verificar` corre lo mismo que el CI (unos 15 s con caché), incluido clippy compilando para Windows desde Linux. `npm run capturas` saca todas las pantallas en claro y oscuro.

## Hoja de ruta

- [ ] Diagnóstico «¿por qué está lenta?»: días sin reiniciar, reinicio pendiente de Windows Update, disco casi lleno, disco mecánico.
- [ ] Tareas programadas de terceros (actualizadores) en «Al prender la PC».
- [ ] Medir antes y después de cada cambio y mostrar la diferencia real.
- [ ] Historial de cambios con «Deshacer todo».
- [x] Actualizaciones desde la app, firmadas.
- [ ] Instalador firmado.
- [ ] Interfaz en inglés.

## Licencia

[MIT](LICENSE) © 2026 Jonathan Pérez ([@Jjonathanpp](https://github.com/Jjonathanpp))
