# 2026-11-29 · Arranque del código (MVP completo, sin probar en Windows)

Pedido: «Arrancá, hacé todo lo que puedas». Durante la sesión sumé: usar skills (buscar e instalar con find-skills), el repo `Jjonathanpp/rust-optimazer` con Actions, y **ub-mode** de Uncle Bob como forma de trabajo (Clean Code + SOLID).

## Qué se hizo y por qué

| # | Acción | Por qué |
|---|---|---|
| 1 | Instalé Rust 1.100.1 con rustup (sin sudo) y el target `x86_64-pc-windows-gnu`. | T-1.1.1. El target permite chequear el código de Windows desde Linux. |
| 2 | Instalé la skill `tauri-v2` (8,7 mil instalaciones), después de leerla. | No había skill de Tauri. Es solo documentación, sin scripts. |
| 3 | Instalé la skill `ub-mode` en `~/.claude/skills/ub-mode`. | Pedido mío: Clean Code y SOLID como base. |
| 4 | **No** se pudieron instalar `crapper`, `dryer` y `mutator`: el sistema de permisos bloqueó el `pipx install`. | Quedó como T-1.3.1 para hacerlo yo (comando abajo). |
| 5 | Scaffold con `create-tauri-app` (React + TS) y workspace de Cargo: `nucleo` + `src-tauri`. | D-08: la lógica se testea sin ventana. |
| 6 | Núcleo en Rust con TDD: catálogo (~80 procesos), semáforo, agrupar procesos, arranque (StartupApproved), limpieza, monitor y errores con código. 30 tests. | EP-2 a EP-5. |
| 7 | `win/real.rs` (registro, WM_CLOSE, versión del `.exe`, papelera, UAC) y `win/simulado.rs` para Linux. | Un solo borde con Windows (D-08). |
| 8 | Capa de Tauri: 9 comandos y el monitor cada 2 s que se pausa minimizado. | RNF-02. |
| 9 | Interfaz con la skill impeccable: armé `PRODUCT.md` con mis respuestas y elegí la dirección «Detalle de consumo» entre cuatro. | D-12. |
| 10 | Frontend: dominio puro con TDD (formato, sugerencias, errores; 16 tests), 4 pantallas, tema claro y oscuro, datos de ejemplo en el navegador. | EP-3 a EP-7. |
| 11 | Verifiqué con capturas (Chrome headless) en 1100×720 y 860×560, claro y oscuro. Corregí una doble línea bajo el título, «238,0 GB» → «238 GB» y renglones cortados en ventana chica. El detector de impeccable no encontró problemas. | Ver antes de dar por terminado. |
| 12 | CI (frontend; núcleo en Ubuntu y Windows; app + instalador en Windows), release por tag y Dependabot. | T-1.2.2, T-6.1.2. |
| 13 | Notas: backlog con estado real y tareas nuevas (US-1.3, T-1.1.4, T-6.1.4, US-7.4, T-3.1.4), decisiones D-08 a D-13, README. | Organización. |

## Cómo lo comprobé

- `cargo test -p nucleo` → 30 tests en verde.
- `cargo clippy -D warnings` sin warnings en Linux **y** para Windows (`--target x86_64-pc-windows-gnu`), también la capa de Tauri (con un `windres` falso solo para el chequeo, porque mingw necesita sudo).
- `cargo fmt --check` OK.
- `npm test` → 16 tests en verde. `tsc` y `vite build` OK (JS ~80 KB comprimido).
- Capturas de las 4 pantallas.

## Lo que NO está probado

- **Nada se probó todavía en Windows de verdad.** Compila para Windows, pero el registro, WM_CLOSE, la papelera y UAC se prueban en la VM (US-1.2, T-3.3.2, T-4.2.3, T-5.1.5).
- La ventana de Tauri no la abrí en Linux: faltan las librerías de webkit (necesita `sudo`, T-1.1.4).
- ~~El CI no corrió todavía.~~ Corrió en la rama: 4 jobs en verde (frontend, núcleo en Ubuntu y Windows, app + instalador en Windows). Los tests del núcleo ya pasaron en Windows real. Instaladores: 2,8 MB comprimidos → RNF-01 cumplido.

## Desvíos de ub-mode (honestidad)

- En `catalogo`, `arranque` y `errores.ts` escribí los tests junto con el código, no antes. En `limpieza`, `procesos`, `disco_principal`, el error con código, `formato` y `sugerencias` sí vi primero el test en rojo.
- No corrí crapper, dryer ni mutator (punto 4).
- `DESIGN.md` y el revisor final de impeccable quedaron pendientes (US-7.4) para no gastar tokens en subagentes.

## Para hacer yo

```bash
# Herramientas de calidad de ub-mode (T-1.3.1)
for r in crapper dryer mutator; do pipx install "git+https://github.com/unclebob/$r.git"; done

# Dependencias de Tauri en Linux (T-1.1.4)
sudo apt install libwebkit2gtk-4.1-dev librsvg2-dev libayatana-appindicator3-dev libxdo-dev
cd ~/optimizador-pc/app && npm run tauri dev
```

- Abrir el PR de la rama `feature/mvp-base` hacia `main` y mirar que el CI pase.
- Elegir licencia y nombre definitivo.

## Segunda parte: primera prueba en Windows

Instalé el `setup.exe` del CI en una PC con Windows. En «Apps abiertas» ordené por procesador y cerré «Componente web de Edge»: la app tiró un error y quedó en blanco. Al reabrirla anduvo.

**Causa:** la interfaz de la propia app corre dentro de WebView2 (`msedgewebview2.exe`). Las apps se agrupaban solo por nombre de ejecutable y solo se excluía el proceso principal de la app, no sus hijos. El grupo «Componente web de Edge» (amarillo, cerrable) incluía los procesos de la propia app y de otras (Teams, Widgets). Al cerrarlo, murió la interfaz.

**Arreglo de raíz (ub-mode: rediseñar en vez de parchear):** una app es el programa más sus procesos ayudantes.
- Cada proceso trae su padre. Los «componentes compartidos» del catálogo (`msedgewebview2.exe`, `conhost.exe`) se suman a la app que los abrió.
- La propia app y todo lo que cuelga de ella no aparece nunca.
- Un WebView2 sin dueño conocido es rojo («cerrá la app que lo usa»).
- Tests: 4 nuevos de agrupación (con ciclos de padres) y uno contra el sistema real: un proceso hijo de la propia app no aparece en la lista.

**Además, revisando todo:**
- Tests que corren contra Windows real en el CI: desactivar y reactivar un programa de inicio en el registro (y que la entrada no se borre), id inexistente, descripción de `cmd.exe`, carpetas temporales encontradas.
- La sugerencia «Cerrar» del Resumen ahora pide confirmación (antes cerraba con un clic).
- La papelera nunca se sugiere y viene desmarcada en Limpieza: vaciarla no se puede deshacer.
- El valor «(Predeterminado)» de las claves `Run` ya no aparece como programa.
- Se sacó el `.msi`: solo queda el `setup.exe` en español.

## Tercera parte: ajustes de Windows, modo administrador y procesos protegidos

Pedido: más funciones (administrador bien explicado, IA, Copilot, datos que salen de la PC, procesos de fondo, bajar la RAM). Investigué con WebSearch y la página oficial de Microsoft, y lo resumí en [[04 - Investigación Windows 11]]. Elegí: administrador a pedido, las cuatro tandas y DiagTrack como avanzado.

**Qué se hizo**
- `nucleo/src/ajustes.rs` + `ajustes.json`: 12 ajustes como datos. Lógica pura con TDD (estado, plan de aplicar y deshacer, respaldo, catálogo coherente): 10 tests, de los cuales vi 5 en rojo antes de implementar.
- Respaldo en `respaldo-ajustes.json`: se guarda antes de escribir, deshacer restaura o borra, y aplicar es idempotente.
- `win/real.rs`: leer y escribir DWORD del registro; Copilot con PowerShell (nombre de paquete validado) y la Tienda para reinstalar.
- Test en el CI contra el registro real: aplicar y deshacer «Recall» (HKCU) deja el valor como estaba.
- «¿Por qué no?» en los procesos rojos, con un texto concreto para 19 procesos (`siSeCierra`, con test).
- Pantalla «Ajustes» agrupada por categoría, con «Aplicar lo recomendado» (solo lo verde de registro), confirmación para desinstalar y aviso de modo administrador. Botón de modo administrador también en la barra lateral y en «Al prender la PC». Lógica de la pantalla con TDD (3 tests).
- **Mito descartado:** no hay botón de «liberar RAM» (D-16).

**Cómo lo comprobé:** 49 tests de Rust y 23 de TS; clippy sin warnings en Linux y para Windows; capturas claro/oscuro y 860 px; detector de impeccable sin hallazgos.

**Falta (yo, en la PC con Windows 11):** probar cada ajuste y anotar qué cambia de verdad (T-9.1.8), sobre todo los números de «sugerencias», que varían entre versiones. Medir antes y después (T-9.1.7).
