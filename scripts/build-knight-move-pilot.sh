#!/bin/sh
set -eu
OUT="${1:-public/arcade/knight-move-pilot/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=knight_reset -Wl,--export=knight_open -Wl,--export=knight_tick \
 -Wl,--export=knight_release -Wl,--export=knight_read -Wl,--initial-memory=131072 -Wl,--max-memory=131072 vendor/obono-knightmove/adapter.cpp -o "$OUT"
