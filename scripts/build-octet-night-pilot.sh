#!/bin/sh
set -eu
OUT="${1:-public/arcade/octet-night-pilot/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=oct_reset -Wl,--export=oct_tick -Wl,--export=oct_release -Wl,--export=oct_read \
 -Wl,--initial-memory=131072 -Wl,--max-memory=131072 vendor/fran-alvarez-octet-night/gardens.cpp -o "$OUT"
