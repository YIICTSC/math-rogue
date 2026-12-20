#!/bin/sh
set -eu
OUT="${1:-public/arcade/tackle-box-pilot/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=tackle_reset -Wl,--export=tackle_tick -Wl,--export=tackle_release \
 -Wl,--export=tackle_read -Wl,--export=tackle_probe -Wl,--initial-memory=131072 -Wl,--max-memory=131072 \
 vendor/matt-greer-tackle-box/tackle-box.cpp -o "$OUT"
