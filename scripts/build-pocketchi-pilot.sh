#!/bin/sh
set -eu
OUT="${1:-public/arcade/pocketchi-pilot/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=pet_reset -Wl,--export=pet_restore -Wl,--export=pet_release \
 -Wl,--export=pet_tick -Wl,--export=pet_read -Wl,--initial-memory=131072 -Wl,--max-memory=131072 \
 vendor/fran-pocketchi/adapter.cpp -o "$OUT"
