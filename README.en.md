<div align="center">

<img src="app/src-tauri/icons/caudal.svg" width="96" alt="Caudal icon" />

# Caudal

**See what your Windows PC is busy with, and remove what it doesn't need, without breaking anything.**

[![CI](https://github.com/Jjonathanpp/caudal/actions/workflows/ci.yml/badge.svg)](https://github.com/Jjonathanpp/caudal/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Jjonathanpp/caudal?label=release&color=1f5b6a)](https://github.com/Jjonathanpp/caudal/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-1f5b6a)](LICENSE)
![Windows 10 and 11](https://img.shields.io/badge/Windows-10%20%7C%2011-0b2a36)
![Rust](https://img.shields.io/badge/Rust-core-b7410e?logo=rust&logoColor=white)
![Tauri 2](https://img.shields.io/badge/Tauri-2-24c8db?logo=tauri&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)

<a href="https://github.com/Jjonathanpp/caudal/releases/latest"><img src="https://img.shields.io/badge/Download_for_Windows-.exe_installer-1f5b6a?style=for-the-badge" alt="Download for Windows" height="40" /></a>

[Español](README.md) · **English**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/capturas/resumen-oscuro.png" />
  <img src="docs/capturas/resumen-claro.png" width="820" alt="Caudal's overview screen: CPU, memory and disk, CPU history and three suggestions" />
</picture>

<sub>Overview screen with sample data. It follows the Windows light or dark theme.</sub>

</div>

> [!NOTE]
> The app's interface is in Spanish (Rioplatense). An English interface is on the roadmap.

---

## Contents

- [Why it exists](#why-it-exists)
- [What it does](#what-it-does)
- [What it deliberately doesn't do](#what-it-deliberately-doesnt-do)
- [Guarantees](#guarantees)
- [Screenshots](#screenshots)
- [Install](#install)
- [How it works](#how-it-works)
- [Build from source](#build-from-source)
- [Quality and CI](#quality-and-ci)
- [Roadmap](#roadmap)
- [License](#license)

## Why it exists

Most "PC optimizers" scare people with "1,284 problems found" and sell cleanups that don't make the PC any faster. Caudal is for people who don't know much about computers. It gives each process a name they recognize, explains what it does, and uses a traffic light to show what's safe to touch. Every change can be undone.

## What it does

| Screen | What it solves |
|---|---|
| **Overview** | Whether the PC is calm or under load, in one sentence. Live CPU, memory and disk, the last minute of CPU usage, and up to three concrete suggestions. |
| **Open apps** | Apps are grouped by program, so Chrome's 30 processes show up as one row. Each one has its real name, an explanation and a traffic light: 🟢 safe to close, 🟡 depends on you, 🔴 part of Windows and off limits. Closing first asks the app politely, like clicking its X. If the app starts with Windows, it says so and offers «Cerrar y que no vuelva» (close and keep it from coming back). |
| **Startup** | Programs that start with Windows, Microsoft Store apps included (like Phone Link). They're disabled the same way Task Manager does it: nothing is deleted, and Windows shows the change too. |
| **Cleanup** | Temporary files older than a day and the Recycle Bin, showing up front how much space will be freed. |
| **Windows settings** | Turn off what Windows runs in the background: Copilot, Recall, Widgets, Edge running in the background, background game recording, telemetry, the advertising ID, suggestions and Delivery Optimization. Each setting explains what it changes and shows its real state. |

## What it deliberately doesn't do

| Common promise | Why Caudal skips it |
|---|---|
| "Free up RAM" | Emptying standby memory forces Windows to read everything from disk again. Little free RAM is not a problem: it's cache. |
| "Clean the registry" | It doesn't improve performance and can break programs. |
| Disabling services, Defender or the search indexer | It leaves the PC exposed or breaks search. The only exception is DiagTrack (telemetry), an advanced option that is disabled, never deleted. |

## Guarantees

- **Everything is reversible.** Before changing a registry value, Caudal saves the original. "Undo" puts it back, and if the value didn't exist, it deletes it.
- **"Done" means it's actually done.** After writing, Caudal reads the registry back. If Windows or a policy on the PC rejected the change, it says so.
- **It leaves Windows itself alone.** System processes are red and can't be closed from the app. Instead, it explains what would stop working.
- **Cleanup is conservative.** It only deletes files older than 24 hours, skips files in use, and never follows links or junctions into other folders.
- **Admin rights only when you ask.** Per-user changes work without them. Machine-wide changes explain why they need them, and the app only restarts as administrator if you ask it to.
- **No telemetry.** The only connection happens at launch: it asks GitHub whether there's a new version. Nothing about your PC is sent.

## Screenshots

<table>
  <tr>
    <td><img src="docs/capturas/apps-oscuro.png" alt="Open apps grouped by program, with traffic lights" /></td>
    <td><img src="docs/capturas/arranque-oscuro.png" alt="Programs that start with Windows" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Open apps</sub></td>
    <td align="center"><sub>Startup</sub></td>
  </tr>
  <tr>
    <td><img src="docs/capturas/limpieza-oscuro.png" alt="Temporary files and Recycle Bin cleanup" /></td>
    <td><img src="docs/capturas/ajustes-oscuro.png" alt="Windows settings with their state and the administrator notice" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Cleanup</sub></td>
    <td align="center"><sub>Windows settings</sub></td>
  </tr>
</table>

## Install

1. Download the `.exe` installer from the [latest release](https://github.com/Jjonathanpp/caudal/releases/latest).
2. Run it. Windows asks for permission because Caudal installs into `Program Files`.
3. If **"Windows protected your PC"** appears, it's because the installer isn't signed yet: click **More info → Run anyway**.

**Requirements:** 64-bit Windows 10 or 11 with WebView2 (built into Windows 11 and up-to-date Windows 10).

**To uninstall:** use Settings → Apps. Settings you applied stay as they are, so use "Undo" before uninstalling if you want them back.

## How it works

Caudal is a [Tauri 2](https://tauri.app) desktop app. The UI is React running in Windows' WebView2. All the logic lives in a Rust crate (`nucleo`) that knows nothing about the UI. Both halves talk inside the same process, with no network involved.

```mermaid
flowchart LR
  subgraph UI["UI · React + TypeScript"]
    PANT["pantallas/ (screens)"] --> DOM["dominio/<br/>pure logic with tests"]
    PANT --> API["api.ts<br/>the only door to the backend"]
  end
  API -- "invoke() and events" --> CMD["src-tauri<br/>thin commands"]
  subgraph NUC["nucleo · Rust"]
    LOG["processes · startup · cleanup · settings<br/>decides what to do: pure and tested"] --> WIN["win/<br/>the only door to Windows"]
  end
  CMD --> LOG
  WIN --> REG[("Registry")]
  WIN --> SO[("Processes, windows, Recycle Bin")]
```

**Design rules:**

- **Two doors.** The UI only reaches the backend through `api.ts`, and the core only reaches Windows through `win/`. In a regular browser, `api.ts` serves sample data, so the UI can be designed without Windows. On Linux, `win/` compiles a simulated version that touches nothing.
- **Deciding is separate from doing.** Pure functions decide what to write, like `planear_aplicar` or `valor_aprobado`. They take the function that reads the system as a parameter, so they're tested against a fake registry. Only `win/` actually writes.
- **Catalogs are data.** What each process is (`catalogo.json`) and what each setting does (`ajustes.json`) are JSON files embedded in the binary at compile time. A new registry setting is one more entry, with no new code.
- **Errors are typed end to end.** The Rust `enum Error` reaches the UI as `{ codigo, mensaje }`, and the screen picks what to offer by code, for example "Restart as administrator".

What happens when you toggle a setting:

```mermaid
sequenceDiagram
  actor P as Person
  participant UI as Settings screen
  participant N as nucleo::ajustes
  participant W as win (registry)
  P->>UI: toggles the switch
  UI->>N: aplicar_ajuste("recall")
  N->>N: does it exist? does it need admin?
  N->>W: read current values
  N->>N: planear_aplicar (pure): what to write and back up
  N->>N: save the backup (temp file and rename)
  N->>W: write
  N->>W: read back to confirm
  N-->>UI: Ok, or NoSeAplico / RequiereAdmin
  UI-->>P: the result, right under that setting
```

### Tech stack

| Layer | What it uses |
|---|---|
| Core | Rust 2024 · `sysinfo` (CPU, RAM, disk, processes) · `winreg` (registry) · `windows` (Win32 API) · `serde` · `thiserror` |
| Desktop app | Tauri 2 with just the permissions it needs (`core:default`, checking for updates and restarting) and a local-only CSP · NSIS installer · signed updates |
| UI | React 19 · TypeScript · Tailwind CSS 4 · `lucide-react`. No component library: the JS is 86 KB gzipped |
| Quality | `cargo test` · `clippy -D warnings` · `rustfmt` · Vitest · GitHub Actions on Ubuntu and Windows · Dependabot |

The code (identifiers and comments) is in Spanish, like the app.

### Repository layout

```
app/
├── nucleo/           Rust logic, no UI
│   └── src/
│       ├── ajustes.rs + ajustes.json     settings catalog, backup, apply and undo
│       ├── arranque.rs                   startup programs (Run and StartupApproved)
│       ├── limpieza.rs                   temporary files and Recycle Bin
│       ├── procesos.rs + catalogo.*      processes → apps with name and traffic light
│       ├── sistema.rs                    CPU, RAM and disk via sysinfo
│       └── win/                          real.rs (Windows) · simulado.rs (other systems)
├── src-tauri/        Tauri commands and the monitor that emits state every 2 s
└── src/              UI
    ├── dominio/      pure logic with tests (suggestions, formatting, errors, particles)
    ├── pantallas/    the five screens
    ├── componentes/  shared pieces
    └── api.ts        the only door to the backend (demo.ts in the browser)
scripts/              verificar.sh (CI, locally) · capturas.sh
```

## Build from source

You need [Rust](https://rustup.rs) and Node 22. On Linux you also need the [Tauri dependencies](https://tauri.app/start/prerequisites/#linux).

```bash
cd app
npm install
npm run dev           # UI only, in the browser, with sample data
npm run tauri dev     # the real app
npm run tauri build   # on Windows: the installer, in target/release/bundle/nsis/
```

On Linux the app builds and shows real processes, but startup, cleanup and settings are empty: they're Windows features.

## Quality and CI

- **Tests:** 51 in the core and 48 in the UI, plus Windows-only tests that run against the real registry and API (disabling a startup program, applying and undoing a setting). Logic is written test-first.
- **CI** ([`ci.yml`](.github/workflows/ci.yml)) runs on every push, as four parallel jobs:
  1. UI: types, tests and build;
  2. core on **Ubuntu and Windows**: formatting, clippy and tests;
  3. clippy for the whole app on Windows;
  4. the Windows installer, built without LTO to keep it fast, kept as a downloadable artifact. The Rust cache is only saved on `main`.
- **Release** ([`release.yml`](.github/workflows/release.yml)): a `vX.Y.Z` tag (matching the version in `app/package.json`) builds the installer, signs the update and creates a draft release. Once it's published, installed copies offer «Actualizar» on their own.
- **Locally:** `npm run verificar` runs the same checks as CI (about 15 s with cache), including clippy cross-compiling for Windows from Linux. `npm run capturas` screenshots every screen in light and dark.

## Roadmap

- [ ] "Why is it slow?" diagnosis: days since the last restart, a pending Windows Update restart, an almost full disk, a spinning hard drive.
- [ ] Third-party scheduled tasks (updaters) in Startup.
- [ ] Measure before and after each change and show the real difference.
- [ ] Change history with "Undo all".
- [x] Signed in-app updates.
- [ ] Signed installer.
- [ ] English interface.

## License

[MIT](LICENSE) © 2026 Jonathan Pérez ([@Jjonathanpp](https://github.com/Jjonathanpp))
