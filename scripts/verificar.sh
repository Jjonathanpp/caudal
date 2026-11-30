#!/usr/bin/env bash
# Corre en la PC lo mismo que el CI, para enterarse antes de pushear.
#   npm run verificar           todo (unos segundos con caché)
#   npm run verificar -- rapido sin el chequeo del código de Windows
set -euo pipefail

cd "$(dirname "$0")/../app"
rapido="${1:-}"

paso() {
  local nombre="$1"
  shift
  local inicio=$SECONDS
  printf '\n▶ %s\n' "$nombre"
  "$@"
  printf '✔ %s (%ss)\n' "$nombre" "$((SECONDS - inicio))"
}

paso "Tipos del frontend" npx tsc --noEmit
paso "Tests del frontend" npm test --silent
paso "Formato de Rust" cargo fmt --all --check
paso "Clippy del núcleo" cargo clippy -p nucleo --all-targets -- -D warnings
paso "Tests del núcleo" cargo test -p nucleo --quiet

if [[ "$rapido" == "rapido" ]]; then
  echo
  echo "Listo (sin el chequeo de Windows)."
  exit 0
fi

if ! rustup target list --installed | grep -q x86_64-pc-windows-gnu; then
  echo
  echo "Falta el target de Windows: rustup target add x86_64-pc-windows-gnu"
  exit 1
fi

# Tauri compila el ícono y el manifiesto con windres (de mingw, que pide sudo).
# Para chequear el código alcanza con un windres falso que deja el archivo vacío.
falso="$(mktemp -d)"
trap 'rm -rf "$falso"' EXIT
cat >"$falso/windres" <<'EOF'
#!/bin/sh
while [ $# -gt 0 ]; do
  case "$1" in
    --output|-o) shift; : > "$1" ;;
    --output=*) : > "${1#--output=}" ;;
  esac
  shift
done
EOF
chmod +x "$falso/windres"
cp "$falso/windres" "$falso/x86_64-w64-mingw32-windres"

PATH="$falso:$PATH" paso "Clippy de toda la app para Windows" \
  cargo clippy --workspace --all-targets --target x86_64-pc-windows-gnu -- -D warnings

echo
echo "Listo: pasa lo mismo que en el CI (los tests contra Windows real corren solo en el CI)."
