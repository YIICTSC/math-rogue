#!/bin/sh
set -eu
OUT="${1:-public/arcade/ring-puzzle-pilot/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=ring_reset -Wl,--export=ring_tick \
 -Wl,--export=ring_release -Wl,--export=ring_read -Wl,--initial-memory=131072 -Wl,--max-memory=131072 \
 vendor/skuratovich-ring-puzzle/ring.cpp -o "$OUT"
