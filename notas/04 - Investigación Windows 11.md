---
tipo: investigacion
creado: 2026-11-29
estado: decidido 2026-11-29
---

# Investigación: qué hace Windows 11 que consume o saca datos

Pregunta: ¿qué hace Windows 11 en segundo plano (IA, Copilot, datos, publicidad, procesos que no tienen que ver con lo que estoy haciendo) que pone lenta la PC, y qué puede cambiar el optimizador de forma **segura y reversible**?

> [!warning] Antes de programar
> Casi todo esto se hace escribiendo **directivas en el registro** (las mismas que usan las empresas con Group Policy o Intune). Varias fuentes son blogs y foros; marqué cuáles son oficiales de Microsoft. **Cada ajuste hay que probarlo en mi PC con Windows 11** antes de darlo por bueno, porque algunos valores cambian entre versiones y en Windows 11 **Home** no todas las directivas se respetan.

## 1. Resumen honesto

| Qué | ¿Ahorra RAM/CPU? | ¿Privacidad? | Veredicto |
|---|---|---|---|
| Widgets (noticias y clima) | **Sí** (abre procesos de WebView2 todo el tiempo) | Sí | ✅ Incluir |
| Edge en segundo plano y «startup boost» | **Sí** (Edge queda abierto aunque lo cierres) | — | ✅ Incluir |
| Copilot (app) | **Sí** si arranca solo | Sí | ✅ Incluir (desinstalar es reversible) |
| Recall (capturas de pantalla con IA) | Sí, en PCs Copilot+ | **Mucha** | ✅ Incluir |
| IA de Paint (Cocreator, Relleno generativo, Image Creator) | Poco | Sí | ✅ Incluir |
| Publicidad y «sugerencias» (Inicio, pantalla de bloqueo, Configuración) | Poco | Sí | ✅ Incluir |
| ID de publicidad y experiencias personalizadas | No | **Sí** | ✅ Incluir |
| Telemetría al mínimo permitido | Poco | **Sí** | ✅ Incluir, explicando el límite de Home |
| Servicio DiagTrack (telemetría) | Poco | Sí | 🟨 Opcional, «avanzado» |
| Grabación de juegos en segundo plano (Game DVR) | **Sí al jugar** | — | ✅ Incluir |
| Optimización de entrega (subir actualizaciones a otras PC por internet) | **Red** | — | ✅ Incluir (modo sin compartir) |
| Apps de la Tienda en segundo plano | Sí | — | 🟨 Con aviso: rompe notificaciones de algunas apps |
| Apps preinstaladas (Clipchamp, Noticias, Solitario…) | Disco, algo de RAM | — | 🟨 Más adelante (reversible por la Tienda) |
| «Liberar RAM» / vaciar memoria en espera | **No** (empeora) | — | ❌ Mito, no se hace |
| Desactivar SysMain, el indexador o Defender | No / empeora | — | ❌ No se hace |
| Borrar servicios (`sc delete`) | — | — | ❌ No es reversible |

## 2. Detalle de cada ajuste

Notación: **HKCU** = solo mi usuario (no necesita admin). **HKLM** = toda la PC (**necesita administrador**). Todos son DWORD salvo que diga otra cosa.

### 2.1 Inteligencia artificial

**Copilot (la app)**
- La directiva vieja `TurnOffWindowsCopilot` (`Software\Policies\Microsoft\Windows\WindowsCopilot`) está **deprecada** y Microsoft aclara que no aplica a la nueva app de Copilot. [Microsoft: Policy CSP WindowsAI](https://learn.microsoft.com/en-us/windows/client-management/mdm/policy-csp-windowsai)
- La nueva Copilot es una app de la Tienda: lo que funciona es **desinstalarla** (se puede reinstalar desde la Tienda) y sacarla del arranque. Hay una directiva nueva `RemoveMicrosoftCopilotApp` para empresas, no confirmada en docs oficiales. [letsdatascience](https://letsdatascience.com/news/microsoft-intune-enables-removal-of-copilot-app-5846d4f3) · [dope.security](https://dope.security/post/how-to-disable-copilot-for-employees)
- ⚠️ Puede volver a instalarse con actualizaciones: el optimizador tiene que **detectar** si volvió.

**Recall** (solo PCs «Copilot+»)
- `DisableAIDataAnalysis = 1` en `Software\Policies\Microsoft\Windows\WindowsAI`. ✅ Verificado (29/11): alcance de usuario **y** de equipo, así que se puede poner en HKCU sin admin. Oficial: «Turn off saving snapshots for Windows», Windows 11 24H2 con KB5055627 o posterior. [Microsoft](https://learn.microsoft.com/en-us/windows/client-management/mdm/policy-csp-windowsai) · [TAMU](https://docs.security.tamu.edu/docs/endpoint-security/policies/MSRecall/)
- Si la PC no es Copilot+, Recall no existe: el optimizador lo tiene que mostrar como «No aplica en esta PC».

**IA de Paint**
- `DisableCocreator`, `DisableGenerativeFill`, `DisableImageCreator` = 1 (directivas oficiales WindowsAI, alcance de equipo → HKLM). [Microsoft](https://learn.microsoft.com/en-us/windows/client-management/mdm/policy-csp-windowsai) · [Pureinfotech](https://pureinfotech.com/disable-ai-features-paint-windows-11/)
- ✅ Verificado en Microsoft Learn (29/11): clave `HKLM\Software\Microsoft\Windows\CurrentVersion\Policies\Paint`, valores `DisableCocreator`, `DisableGenerativeFill`, `DisableImageCreator`. Solo de equipo (admin). Windows 11 22H2 o 24H2 actualizados.
- Bloc de notas: no encontré una directiva oficial. **No se incluye** hasta confirmarla.

**Click to Do / agente de Configuración**: existen `DisableClickToDo` y `DisableSettingsAgent`, pero están en vista previa (Insider). Quedan para más adelante. [Microsoft: policies in preview](https://learn.microsoft.com/en-us/windows/client-management/mdm/policies-in-preview)

### 2.2 Procesos de fondo que no tienen que ver conmigo

**Widgets**
- `AllowNewsAndInterests = 0` en HKLM `SOFTWARE\Policies\Microsoft\Dsh` (oficial). [Microsoft: Policy CSP NewsAndInterests](https://learn.microsoft.com/windows/client-management/mdm/policy-csp-newsandinterests)
- Los Widgets corren sobre WebView2: liberan procesos y RAM. Sin cifras oficiales: **medirlo** antes y después en mi PC.

**Microsoft Edge**
- `StartupBoostEnabled = 0`: Edge deja de arrancar con Windows «por si acaso». [Microsoft](https://learn.microsoft.com/DeployEdge/microsoft-edge-browser-policies/startupboostenabled)
- `BackgroundModeEnabled = 0`: Edge se cierra de verdad cuando cerrás la última ventana. [Microsoft](https://learn.microsoft.com/DeployEdge/microsoft-edge-browser-policies/backgroundmodeenabled)
- Ruta: HKLM `SOFTWARE\Policies\Microsoft\Edge`. Microsoft dice que el impacto es «limitado»; CIS recomienda apagarlo. Contra: Edge abre un poco más lento. [Microsoft Support](https://support.microsoft.com/en-US/edge/get-help-with-startup-boost)

**Apps de la Tienda en segundo plano**
- `LetAppsRunInBackground = 2` (forzar «no») en HKLM `SOFTWARE\Policies\Microsoft\Windows\AppPrivacy`. [Winaero](https://winaero.com/windows-11-disable-background-apps) · [Microsoft Support](https://support.microsoft.com/windows/83f2de44-d2d9-2b29-4649-2afe0913360a)
- ⚠️ Apps de la Tienda como WhatsApp o Teams pueden dejar de mostrar notificaciones. Va con aviso amarillo, no en el modo recomendado.

**Grabación de juegos (Game DVR)**
- `AllowGameDVR = 0` en HKLM `SOFTWARE\Policies\Microsoft\Windows\GameDVR` (CIS lo recomienda). [STIG V-253399](https://www.stigviewer.com/stigs/microsoft_windows_11/2026-05-19/finding/V-253399) · [CIS](https://www.tenable.com/audits/items/CIS_Microsoft_Intune_for_Windows_11_v4.0.0_L1.audit:8234597a00e14bbb5f5b28d9849b5410)
- Mejora al jugar si no uso la grabación. No encontré cifras.

**Optimización de entrega** (Windows usa mi internet para pasarle actualizaciones a otras PC)
- `DODownloadMode = 0` (solo descarga, sin compartir) en HKLM `SOFTWARE\Policies\Microsoft\Windows\DeliveryOptimization`. **No usar 99 ni 100**: el 100 está deprecado y puede romper descargas. [Microsoft FAQ](https://learn.microsoft.com/windows/deployment/do/waas-delivery-optimization-faq) · [Microsoft referencia](https://learn.microsoft.com/windows/deployment/do/waas-delivery-optimization-reference)
- Las actualizaciones se siguen descargando normal.

### 2.3 Datos y métricas que salen de la PC

**Telemetría (datos de diagnóstico)**
- Windows 11 tiene tres niveles: apagado (solo Enterprise/Education), **Obligatorio** y Opcional. [Microsoft](https://learn.microsoft.com/windows/privacy/changes-to-windows-diagnostic-data-collection)
- En **Home y Pro lo mínimo es «Obligatorio»**: `AllowTelemetry = 1` en HKLM `SOFTWARE\Policies\Microsoft\Windows\DataCollection` lo fuerza y apaga el «Opcional». [CIS](https://tenable.com/audits/items/CIS_Microsoft_Intune_for_Windows_11_v3.0.1_L1.audit:63bd5ecc4dd7645f295e63a5fa3ea822) · [WindowsForum](https://windowsforum.com/threads/force-lower-windows-11-telemetry-with-registry-policy-allowtelemetry-guide.411934/)
- **Honestidad:** el optimizador **no puede apagar la telemetría del todo en Home**. Lo tiene que decir así.
- Servicio **DiagTrack**: se puede deshabilitar (`Start = 4`) y volver a habilitar (`Start = 2`). Las guías dicen que igual se envía lo esencial. **Nunca borrarlo** (`sc delete`). [NinjaOne](https://www.ninjaone.com/blog/how-to-disable-telemetry-in-windows-11/)

**Publicidad, sugerencias y seguimiento** (HKCU, sin admin)
- ID de publicidad: `Enabled = 0` en `Software\Microsoft\Windows\CurrentVersion\AdvertisingInfo`. [PDQ](https://www.pdq.com/blog/how-to-disable-ads-on-windows/)
- Sugerencias y anuncios: valores `SubscribedContent-…Enabled = 0` en `Software\Microsoft\Windows\CurrentVersion\ContentDeliveryManager` (pantalla de bloqueo 338387, Configuración 338393 / 353694 / 353696, consejos 338389 / 310093), además de `SilentInstalledAppsEnabled = 0` (que no instale apps sugeridas solo). ⚠️ Los números **cambian entre guías y versiones**: verificar uno por uno en mi PC. [Winaero](https://winaero.com/how-to-disable-ads-in-windows-11) · [Microsoft Tech Community](https://techcommunity.microsoft.com/discussions/windows10space/how-to-enable-or-disable-suggested-content-in-the-settings-app---additional-info/4268840) · [ElevenForum](https://elevenforum.com/t/disable-ads-in-windows-11.8004/)
- Experiencias personalizadas con datos de diagnóstico, historial de actividad y frecuencia de comentarios: **falta investigarlos** (no entraron en esta búsqueda).

### 2.4 Apps preinstaladas

- Se desinstalan por usuario (`Remove-AppxPackage`) y **se pueden reinstalar desde la Tienda**. Para todos los usuarios hace falta admin y `-AllUsers`. [Windows Report](https://windowsreport.com/remove-windows-apps-using-powershell/) · [Microsoft Tech Community](https://techcommunity.microsoft.com/discussions/windows11/how-to-remove-all-the-bloatware-apps-from-windows-11/4551202)
- ⚠️ No hay una lista oficial de «seguras». **Nunca usar comodines** (uno borró Widgets, Game Bar y más). Solo una lista cerrada y revisada a mano: Clipchamp, Noticias, Clima, Solitario, Copilot, Juegos de Microsoft, Introducción…

## 3. Mitos: lo que el optimizador NO va a hacer, y por qué

- **«Liberar RAM» o vaciar la memoria en espera.** Lo que hacen esos programas es llamar a `EmptyWorkingSet`, que saca memoria de los programas y la manda a la lista de espera. Esa memoria «en espera» es caché: Windows la usa para abrir rápido lo que ya usaste y la entrega al instante si un programa la necesita. Vaciarla hace que todo se vuelva a leer del disco. Que haya poca RAM «libre» **no es un problema**. [Ask Leo](https://askleo.com/8239) · [gHacks](https://www.ghacks.net/2018/10/29/remove-stutter-in-windows-10-games-with-intelligent-standby-list-cleaner/) · [Microsoft Q&A](https://learn.microsoft.com/en-us/answers/questions/3922350/would-it-be-possible-to-completely-remove-standby)
  - Lo que **sí** baja la RAM de verdad es que haya menos cosas abiertas: Widgets, Edge en segundo plano, Copilot, apps al inicio. Eso es lo que el optimizador va a ofrecer, **midiendo antes y después**.
- **Desactivar SysMain (Superfetch) o el indexador de búsqueda:** empeora la velocidad o rompe la búsqueda del menú Inicio.
- **Desactivar Defender o la integridad de memoria:** deja la PC expuesta. Nunca.
- **Borrar servicios o tareas:** no se puede deshacer.

## 4. Propuesta de diseño

**Catálogo de ajustes en datos** (como `catalogo.json`), cada uno con: id, nombre, explicación en criollo, categoría (IA, fondo, datos, publicidad, juegos, red), qué mejora (RAM, CPU, red, privacidad), si necesita administrador, riesgo (verde/amarillo), en qué ediciones aplica y la lista de cambios en el registro.

**Reversible siempre:** antes de cambiar un valor se guarda el original en un respaldo (`%APPDATA%\com.optimizadorpc.app\respaldo.json`). «Deshacer» deja todo como estaba, incluso si el valor no existía. Aplicar dos veces da lo mismo (idempotente).

**Estado real:** la app lee el registro y muestra si cada ajuste está aplicado. Si Windows lo revierte con una actualización, se ve.

**Pruebas:** la lógica es pura y tiene tests (decidir qué escribir, construir el respaldo, deshacer); el CI en Windows prueba ajustes de HKCU contra el registro real, como ya hace con el arranque.

**Antes y después:** para «Modo liviano», la app mide la RAM y la cantidad de procesos antes y un rato después, y muestra la diferencia real. Si no bajó, lo dice.

**Pantalla nueva «Windows»** (o «Privacidad y fondo»), agrupada por categoría, con un botón **«Aplicar lo recomendado»** (solo lo verde) y cada ajuste con su switch y su «¿qué cambia?».

**Administrador:** ver la decisión abajo. Los ajustes de HKCU funcionan sin admin; los de HKLM muestran un candado con el motivo.

**Procesos protegidos «bien explicados»:** en Apps abiertas, cada app roja tiene un «¿Por qué no se puede cerrar?» con una explicación concreta (qué deja de funcionar si se cierra).

## 5. Decisiones (29/11)

1. **Administrador:** la app abre normal y ofrece «Activar modo administrador», explicando qué cambia y por qué Windows pide permiso (D-15).
2. **Primera tanda:** IA (Copilot, Recall, Paint), procesos de fondo (Widgets, Edge, grabación de juegos), datos y publicidad (telemetría al mínimo, ID de publicidad, sugerencias, Optimización de entrega) y explicar los procesos protegidos. Es la épica EP-9 del [[02 - Backlog]].
3. **DiagTrack:** sí, en «Avanzado», deshabilitado (nunca borrado) y reversible.
4. Cambia el alcance de [[01 - Requisitos]]: entra el servicio DiagTrack como única excepción a «no tocar servicios».
