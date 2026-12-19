#!/bin/sh
set -eu
OUT="${1:-public/arcade/logix-pilot/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=logix_reset -Wl,--export=logix_open -Wl,--export=logix_gate \
 -Wl,--export=logix_wire -Wl,--export=logix_tick -Wl,--export=logix_release -Wl,--export=logix_read \
 -Wl,--initial-memory=131072 -Wl,--max-memory=131072 vendor/filmote-logix/adapter.cpp -o "$OUT"
