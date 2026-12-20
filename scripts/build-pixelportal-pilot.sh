#!/bin/sh
set -eu
OUT="${1:-public/arcade/pixelportal-pilot/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=pa_reset -Wl,--export=pa_tick -Wl,--export=pa_release -Wl,--export=pa_read \
 -Wl,--initial-memory=131072 -Wl,--max-memory=131072 vendor/jaguile6-pixelportal/tidal-arches.cpp -o "$OUT"
