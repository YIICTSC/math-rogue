#!/bin/sh
set -eu
OUT="${1:-public/arcade/jelliboi-pilot/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=jb_reset -Wl,--export=jb_tick -Wl,--export=jb_release -Wl,--export=jb_read \
 -Wl,--initial-memory=131072 -Wl,--max-memory=131072 vendor/freezingsnail-jelliboi/lantern-tide.cpp -o "$OUT"
