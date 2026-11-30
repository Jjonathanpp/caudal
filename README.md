# Optimizador PC

App de escritorio para **Windows** que le muestra a gente que no sabe de computadoras qué está consumiendo su PC, en criollo, y la ayuda a sacar lo que sobra **sin riesgo de romper nada**.

> Nombre provisorio. El repo se llama `rust-optimazer`.

## Qué hace (MVP)

| Pantalla | Qué resuelve |
|---|---|
| **Resumen** | En una línea, si la PC está tranquila o exigida; memoria, disco, historial del procesador del último minuto y hasta 3 sugerencias concretas. |
| **Apps abiertas** | Las apps agrupadas por programa (30 procesos de Chrome = una fila), con nombre real, una explicación y un semáforo: 🟢 se puede cerrar · 🟡 depende de vos · 🔴 es de Windows (no se puede tocar). Cerrar pide primero el cierre amable, como tocar la X. |
| **Al prender la PC** | Los programas que arrancan con Windows. Se desactivan con el mismo mecanismo que el Administrador de tareas: es reversible y se ve también desde Windows. |
| **Limpieza** | Temporales de más de un día y la papelera, mostrando cuánto se libera. |

Lo que **no** hace, a propósito: tocar servicios de Windows, «limpiar el registro» o «liberar RAM». No sirven o pueden romper cosas.

## Arquitectura

```
app/
├── nucleo/        Lógica en Rust, sin interfaz. Todo lo que se puede decidir sin tocar
│   └── src/win/   el sistema es puro y tiene tests. `win/` es la única puerta a la API
│                  de Windows (`real.rs`); en Linux compila `simulado.rs`, que no toca nada.
├── src-tauri/     Capa delgada de Tauri 2: cada comando llama al núcleo y devuelve el resultado.
└── src/           Interfaz en React + TypeScript + Tailwind.
    ├── dominio/   Tipos (espejo de Rust), formato de números, sugerencias y errores: puro y testeado.
    ├── api.ts     Única puerta al backend. En un navegador común usa datos de ejemplo (demo.ts).
    ├── componentes/ y pantallas/
notas/             Bóveda de Obsidian (requisitos, backlog, decisiones): es local, no está en el repo.
```

El frontend y el backend se hablan con `invoke()` dentro del mismo programa: no hay red ni backend remoto.

## Desarrollo

Requisitos: [Rust](https://rustup.rs), Node 22 y, en Linux, las [dependencias de Tauri](https://tauri.app/start/prerequisites/#linux):

```bash
sudo apt install libwebkit2gtk-4.1-dev librsvg2-dev libayatana-appindicator3-dev libxdo-dev
```

```bash
cd app
npm install
npm run dev          # solo la interfaz, en el navegador, con datos de ejemplo (http://localhost:1420)
npm run tauri dev    # la app de verdad (en Linux: procesos reales; arranque y limpieza vacíos)
npm run test:watch   # tests del frontend que se vuelven a correr al guardar
cargo test -p nucleo # tests del núcleo
```

Antes de pushear:

```bash
npm run verificar            # lo mismo que el CI, en ~15 s: tipos, tests, formato, clippy y el código de Windows
npm run verificar -- rapido  # sin el chequeo de Windows
npm run capturas             # capturas de todas las pantallas en app/capturas/ (1100×720 y 860×560, claro y oscuro)
npm run capturas -- apps     # solo algunas pantallas
```

`verificar` necesita el target de Windows (`rustup target add x86_64-pc-windows-gnu`); no hace falta mingw: usa un `windres` falso solo para el chequeo. `capturas` usa Google Chrome o Chromium.

## CI/CD

- **CI** (`.github/workflows/ci.yml`), en cada push a cualquier rama (el PR muestra esos checks): tipos, tests y build del frontend; formato, clippy y tests del núcleo en Ubuntu **y Windows**; compilación de la app y del instalador en Windows, que queda como artefacto descargable. Los tres jobs corren en paralelo, y un push que solo cambia archivos `.md` no lo dispara.
- **Release** (`.github/workflows/release.yml`): al pushear un tag `vX.Y.Z` arma el instalador y crea un release en borrador.
- **Dependabot** revisa las dependencias de Cargo, npm y Actions una vez por mes.

## Forma de trabajo

- Clean Code y SOLID con [ub-mode](https://github.com/unclebob/ub-mode): TDD (primero el test que falla), lógica de negocio en funciones puras, el sistema operativo solo en los bordes.
- Commits chicos con el ID de la tarea del backlog: `feat(nucleo): … (T-3.2.1)`.
- Ramas + PR hacia `main`; el CI tiene que pasar antes de mergear.
