---
tipo: backlog
creado: 2026-11-16
actualizado: 2026-11-30
---

# Backlog — Optimizador de PC

## Cómo uso este backlog

- **Épica (EP-x)** → **Historia (US-x.y)** → **Tarea (T-x.y.z)**. Cada tarea dura **2 h como máximo**; si es más larga, se parte.
- **Prioridad (MoSCoW):** Must = sin esto no hay MVP · Should = importante, pero puede esperar · Could = si sobra tiempo.
- **Estados:** `[ ]` pendiente · `[/]` en curso o hecha sin probar en Windows · `[x]` hecha. Al terminar una tarea, se anota la fecha.
- Las historias referencian los requisitos de [[01 - Requisitos]] (RF/RNF).
- Commits con el ID de la tarea: `feat(nucleo): monitor de CPU en vivo (T-2.1.2)`.
- Lo que haga en cada sesión va en `Conversaciones/AAAA-MM-DD-tema.md`.

> [!warning] Probar en Windows
> Todo lo marcado `[/]` está programado y compila para Windows (lo chequea el CI), pero falta probarlo en la VM. Eso es la EP-1 (US-1.2).

## Resumen

| Épica | Nombre | Prioridad | Estimado | Estado |
|---|---|---|---|---|
| EP-1 | Base del proyecto | Must | 17 h | 🟨 en curso |
| EP-2 | Monitor del sistema | Must | 8 h | 🟨 falta medir en Windows |
| EP-3 | Apps entendibles | Must | 14 h | 🟨 falta probar en Windows |
| EP-4 | Programas de arranque | Must | 12 h | 🟨 falta probar en Windows |
| EP-5 | Limpieza | Must | 8 h | 🟨 falta probar en Windows |
| EP-6 | Distribución | Must (8 h) / Should (4 h) | 12 h | 🟨 en curso |
| EP-7 | Experiencia de uso | Should | 11 h | 🟨 en curso |
| EP-9 | Ajustes de Windows (IA, fondo, datos) | Must | 22 h | 🟨 falta probar en Windows |
| EP-8 | Después del MVP | Could | — | ⬜ |

---

## EP-1 · Base del proyecto (Must)

### US-1.1 — Como desarrollador, quiero el proyecto armado y compilando, para poder empezar a programar.
- [x] T-1.1.1 Instalar Rust (rustup), Node LTS y el target de Windows. (1 h) — 2026-11-29. Rust 1.100.1.
- [ ] T-1.1.4 Instalar las dependencias de Tauri en Linux (necesita `sudo`, ver README) y abrir la app con `npm run tauri dev`. (1 h)
- [x] T-1.1.2 Crear el proyecto con Tauri 2 + React + TS + Tailwind en `app/`, con el workspace `nucleo` + `src-tauri`. (2 h) — 2026-11-29
- [/] T-1.1.3 Repo en GitHub (`Jjonathanpp/rust-optimazer`, público) con `.gitignore` y README. (1 h) — 2026-11-29. **Falta elegir licencia.**

### US-1.2 — Como desarrollador, quiero compilar y probar en Windows sin tener Windows instalado.
- [ ] T-1.2.1 Armar una VM con Windows 11 (VirtualBox) y una instantánea «limpia». (2 h)
- [x] T-1.2.2 Workflow de GitHub Actions en `windows-latest` que compile y suba el `setup.exe` como artefacto. (2 h) — 2026-11-29. Primera corrida en verde (4 jobs); el artefacto con `.exe` + `.msi` pesa 2,8 MB comprimido.
- [ ] T-1.2.3 Bajar el artefacto, instalarlo en la VM y anotar el tamaño del instalador (RNF-01). (1 h)

### US-1.3 — Como desarrollador, quiero que la calidad la controle una herramienta y no mi memoria (ub-mode).
- [ ] T-1.3.1 Instalar `crapper`, `dryer` y `mutator` (ver [[2026-11-29-arranque-del-codigo]]) y correrlos sobre `nucleo` y `src`. (1 h)
- [ ] T-1.3.2 Sumar al CI los gates de ub-mode: CRAP < 10 y duplicación < 0,8. (2 h)
- [ ] T-1.3.3 Proteger `main` en GitHub: PR obligatorio y CI en verde para mergear. (1 h)

### US-1.4 — Como desarrollador, quiero enterarme rápido si algo se rompió, para iterar sin esperar al CI.
- [x] T-1.4.1 CI en paralelo (el instalador no espera a los tests), sin correr cuando solo cambian notas o `.md`, y actions al día. (1 h) — 2026-11-30
- [x] T-1.4.2 `npm run verificar`: lo mismo que el CI en la PC, incluido el chequeo del código de Windows con un `windres` falso. (1 h) — 2026-11-30
- [x] T-1.4.3 `npm run capturas`: todas las pantallas en 1100×720 y 860×560, claro y oscuro, con datos de ejemplo. (1 h) — 2026-11-30

## EP-2 · Monitor del sistema (Must) — RF-01, RNF-02

### US-2.1 — Como usuario, quiero ver cuánto CPU, RAM y disco se está usando, para saber si mi PC está exigida.
- [x] T-2.1.1 `Sistema::estado()` con `sysinfo`: CPU, RAM y disco principal, con tests. (2 h) — 2026-11-29
- [x] T-2.1.2 Evento `estado-sistema` cada 2 s, pausado con la ventana minimizada. (2 h) — 2026-11-29
- [x] T-2.1.3 Renglones de memoria y disco en la pantalla Resumen. (2 h) — 2026-11-29
- [/] T-2.1.4 Historial de CPU del último minuto (barras). **Falta medir el consumo propio de la app en Windows (RNF-02).** (2 h)

## EP-3 · Apps entendibles (Must) — RF-02 a RF-05, RNF-05

### US-3.1 — Como usuario, quiero ver qué apps consumen más, con nombres que entienda.
- [x] T-3.1.1 Listar procesos y agruparlos por ejecutable (`procesos::agrupar`, con tests). (2 h) — 2026-11-29
- [/] T-3.1.2 Leer del `.exe` la descripción (`win::descripcion_del_exe`). El ícono queda para T-3.1.4. (2 h)
- [x] T-3.1.3 Pantalla «Apps abiertas» ordenada por memoria o procesador, con buscador. (2 h) — 2026-11-29

### US-3.2 — Como usuario, quiero saber si una app es segura de cerrar.
- [x] T-3.2.1 Formato del catálogo JSON (nombre, categoría, explicación, semáforo). (1 h) — 2026-11-29
- [x] T-3.2.2 Primeras ~80 entradas: procesos del sistema y apps comunes. (2 h) — 2026-11-29
- [x] T-3.2.3 Procesos protegidos (todo lo rojo, y lo desconocido dentro de `C:\Windows`) y semáforo en la interfaz. (2 h) — 2026-11-29

### US-3.3 — Como usuario, quiero cerrar una app que consume mucho.
- [/] T-3.3.1 `cerrar_app`: primero el cierre amable (WM_CLOSE); forzar es una segunda opción explícita. Rechaza los protegidos. (2 h)
- [x] T-3.3.3 **Bug (probado en Windows):** cerrar «Componente web de Edge» cerraba la propia app (pantalla en blanco). Ahora una app es el programa + sus procesos ayudantes (WebView2 se suma a quien lo abrió), la propia app y sus hijos no aparecen nunca y un WebView2 sin dueño es rojo. Con tests. (2 h) — 2026-11-29
- [ ] T-3.3.2 Probar en la VM con Word con un documento sin guardar. (1 h)

## EP-4 · Programas de arranque (Must) — RF-06, RF-07, RNF-04

### US-4.1 — Como usuario, quiero ver qué programas arrancan con Windows.
- [/] T-4.1.1 Leer las claves `Run` de HKCU y HKLM (también WOW6432Node) y las carpetas *Inicio*. (2 h)
- [/] T-4.1.2 Leer `StartupApproved` para saber cuáles están deshabilitados. (2 h)
- [x] T-4.1.3 Pantalla «Al prender la PC» con nombre, semáforo y a quién afecta. **El «impacto» sigue pendiente (ver requisitos).** (2 h) — 2026-11-29

### US-4.2 — Como usuario, quiero desactivar un programa de inicio y poder volver atrás.
- [/] T-4.2.1 Activar y desactivar escribiendo en `StartupApproved`, con botón «Deshacer». (2 h)
- [/] T-4.2.2 Si hace falta administrador: aviso y botón «Abrir como administrador» (UAC). (2 h)
- [ ] T-4.2.3 Verificar en la VM que el cambio se ve en el Administrador de tareas y sobrevive a un reinicio. (2 h)

## EP-5 · Limpieza (Must) — RF-08

### US-5.1 — Como usuario, quiero liberar espacio borrando lo que no sirve.
- [x] T-5.1.1 Medir `%TEMP%` y `C:\Windows\Temp` (solo archivos de más de 24 h, sin seguir enlaces). (2 h) — 2026-11-29
- [x] T-5.1.2 Borrar salteando los archivos en uso y devolver cuánto se liberó. Idempotente, con tests. (2 h) — 2026-11-29
- [/] T-5.1.3 Medir y vaciar la papelera (`SHQueryRecycleBinW` / `SHEmptyRecycleBinW`). (1 h)
- [x] T-5.1.4 Pantalla «Limpieza» con elección de zonas, total y resultado. La papelera viene desmarcada (vaciarla no se puede deshacer). (2 h) — 2026-11-29
- [ ] T-5.1.5 Probar en la VM con archivos bloqueados. (1 h)

## EP-6 · Distribución — RNF-01

### US-6.1 — Como usuario, quiero descargar e instalar la app fácilmente. (Must)
- [x] T-6.1.1 Bundler NSIS: instalación por usuario (sin admin), idioma español. Solo `.exe` (se sacó el `.msi`). (2 h) — 2026-11-29
- [ ] T-6.1.4 Ícono propio de la app (hoy tiene el de Tauri). (2 h)
- [/] T-6.1.2 Workflow que crea un release en borrador al pushear un tag `vX.Y.Z`. (2 h) — escrito, falta probarlo.
- [ ] T-6.1.3 Landing simple con botón de descarga (GitHub Pages). (2 h)

### US-6.2 — Como usuario, quiero que la app se actualice sola. (Should)
- [ ] T-6.2.1 Generar las claves de firma de actualizaciones y configurar `tauri-plugin-updater`. (2 h)
- [ ] T-6.2.2 Publicar `latest.json` en el release y probar la actualización de vX a vX+1 en la VM. (2 h)

## EP-7 · Experiencia de uso (Should) — RF-09, RF-10, RNF-06, RNF-08

- [x] US-7.1 Pantalla Resumen con veredicto en una línea y hasta 3 sugerencias (con tests). «Cerrar» pide confirmación y nunca sugiere vaciar la papelera. (4 h) — 2026-11-29
- [/] US-7.2 Deshacer: hecho en «Al prender la PC». Falta un historial de cambios. (4 h)
- [x] US-7.3 Tema claro y oscuro que sigue al de Windows. (2 h) — 2026-11-29
- [ ] US-7.4 Escribir `DESIGN.md` del mundo visual con `/impeccable document`. (1 h)

## EP-9 · Ajustes de Windows (Must) — ver [[04 - Investigación Windows 11]]

### US-9.1 — Como usuario, quiero apagar lo que Windows hace en segundo plano sin entender el registro, y poder volver atrás.
- [x] T-9.1.1 Núcleo de ajustes: catálogo, estado real, plan de aplicar y deshacer con respaldo, idempotente. Con tests. (2 h)
- [/] T-9.1.2 Respaldo en disco (guardar antes de escribir) y escritura en el registro; sin admin en HKLM → «requiere administrador». (2 h)
- [/] T-9.1.3 Catálogo (12 ajustes): IA (Recall, Paint), fondo (Widgets, Edge, grabación de juegos, apps en segundo plano), datos (telemetría, ID de publicidad, sugerencias, Optimización de entrega), avanzado (DiagTrack). (2 h)
- [/] T-9.1.4 Copilot: detectar y desinstalar la app; para volver, abrir la Tienda. (2 h)
- [x] T-9.1.5 Pantalla «Ajustes de Windows» por categoría, con «Aplicar lo recomendado». (2 h)
- [/] T-9.1.6 Test en el CI contra el registro real de Windows (aplicar y deshacer). (1 h)
- [ ] T-9.1.7 Medir la RAM y los procesos antes y después, y mostrar la diferencia real. (2 h)
- [ ] T-9.1.8 Probar cada ajuste en mi PC con Windows 11 y anotar qué cambia de verdad. (3 h)

### US-9.2 — Como usuario, quiero entender por qué la app me pide permisos de administrador.
- [x] T-9.2.1 Botón «Activar modo administrador» con explicación, reutilizable en todas las pantallas. (2 h)

### US-9.3 — Como usuario, quiero saber por qué no puedo cerrar un proceso protegido.
- [x] T-9.3.1 «¿Por qué no se puede cerrar?» en cada app roja, con qué dejaría de andar. (2 h)

## EP-8 · Después del MVP (Could)

- [ ] T-3.1.4 Ícono real de cada app (extraído del `.exe`).
- [ ] Analizador de disco (RF-11).
- [ ] Caché de navegadores (RF-12).
- [ ] Publicar en Microsoft Store.
- [ ] Firma de código (SignPath Foundation, porque el repo es open source).
- [ ] Idioma inglés.
