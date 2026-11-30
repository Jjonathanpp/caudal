#!/usr/bin/env bash
# Saca capturas de todas las pantallas (datos de ejemplo) para revisar la interfaz
# sin abrir la app: 1100×720 y 860×560 (la ventana mínima), en claro y oscuro.
#   npm run capturas                 todas, en app/capturas/
#   npm run capturas -- apps limpieza   solo esas pantallas
set -euo pipefail

cd "$(dirname "$0")/../app"

pantallas=("$@")
if [[ ${#pantallas[@]} -eq 0 ]]; then
  pantallas=(resumen apps arranque limpieza windows)
fi

chrome="$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)"
if [[ -z "$chrome" ]]; then
  echo "Hace falta Google Chrome o Chromium para las capturas."
  exit 1
fi

puerto=4173
salida="capturas"
mkdir -p "$salida"

npm run build --silent >/dev/null
# Se lanza vite directo (no con npx) para que $! sea el proceso a cerrar.
node_modules/.bin/vite preview --port "$puerto" --strictPort >/dev/null 2>&1 &
servidor=$!
trap 'kill "$servidor" 2>/dev/null || true' EXIT

for _ in $(seq 1 50); do
  curl -fs "http://localhost:$puerto" >/dev/null && break
  sleep 0.2
done

for pantalla in "${pantallas[@]}"; do
  for tamano in 1100,720 860,560; do
    for tema in claro oscuro; do
      archivo="$salida/$pantalla-${tamano/,/x}-$tema.png"
      # Se fuerza el tema en los dos casos: si no, Chrome copia el del sistema.
      if [[ "$tema" == "oscuro" ]]; then
        extra=(--force-dark-mode --blink-settings=preferredColorScheme=0)
      else
        extra=(--blink-settings=preferredColorScheme=1)
      fi
      # Con «reducir movimiento» las cifras y los paneles ya están en su lugar final.
      "$chrome" --headless=new --disable-gpu --hide-scrollbars --no-first-run --force-prefers-reduced-motion \
        --window-size="$tamano" --virtual-time-budget=2500 "${extra[@]}" \
        --screenshot="$archivo" "http://localhost:$puerto/#$pantalla" >/dev/null 2>&1
      echo "$archivo"
    done
  done
done
