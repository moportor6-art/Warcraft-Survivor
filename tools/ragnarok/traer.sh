#!/bin/sh
# Copia el juego de Ragnarok Survivor (su repo, github.com/moportor6-art/Rawnarok-Survivor) dentro de este:
# app/src/main/assets/www/ro/. Ragnarok se sigue desarrollando en su repo; para traer una versión nueva:
#   git clone --depth 1 https://github.com/moportor6-art/Rawnarok-Survivor /tmp/ro && sh tools/ragnarok/traer.sh /tmp/ro
set -e
RO="${1:?uso: traer.sh <carpeta del repo Rawnarok-Survivor>}"
AQUI="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$RO/app/src/main/assets/www"; DST="$AQUI/app/src/main/assets/www/ro"
[ -f "$SRC/index.html" ] || { echo "no encuentro $SRC/index.html"; exit 1; }
rm -rf "$DST"; mkdir -p "$DST"
cp -a "$SRC/." "$DST/"
cp "$AQUI/tools/ragnarok/survivor-puente.js" "$DST/survivor-puente.js"
cp "$RO/tests/smoke.cjs" "$AQUI/tests/smoke-ro.cjs"   # su prueba, para la copia de www/ro
# el puente va lo primero de <head>
python3 - "$DST/index.html" <<'PY'
import sys, re
f = sys.argv[1]; s = open(f, encoding='utf-8').read()
tag = '\n<script src="survivor-puente.js"></script>'
m = re.search(r'<meta charset[^>]*>', s) or re.search(r'<head[^>]*>', s)
s = s[:m.end()] + tag + s[m.end():]
open(f, 'w', encoding='utf-8').write(s)
PY
VER=$(sed -n "s/.*def version = '\([^']*\)'.*/\1/p" "$RO/app/build.gradle")
SHA=$(git -C "$RO" rev-parse --short HEAD 2>/dev/null || echo '?')
printf '{"version": "%s", "commit": "%s"}\n' "$VER" "$SHA" > "$DST/version-ro.json"
# sus clases, monstruos y mundos, también en el motor común (crossover con StarCraft y Diablo II)
node "$AQUI/tools/ragnarok/convertir.cjs"
echo "Ragnarok Survivor $VER ($SHA) copiado en $DST ($(du -sh "$DST" | cut -f1))"
