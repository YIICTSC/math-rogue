#!/bin/sh
set -eu
OUT="${1:-public/arcade/floor-fall-pilot/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=floor_reset -Wl,--export=floor_tick \
 -Wl,--export=floor_release -Wl,--export=floor_read -Wl,--initial-memory=131072 -Wl,--max-memory=131072 \
 vendor/pharap-floor-fall/floor.cpp -o "$OUT"
