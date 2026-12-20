#!/bin/sh
set -eu
OUT="${1:-public/arcade/dazzle-glasswind/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin -ffp-contract=off \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=daz_reset -Wl,--export=daz_tick -Wl,--export=daz_clear_input \
 -Wl,--export=daz_read -Wl,--export=daz_tile -Wl,--export=daz_object -Wl,--initial-memory=131072 -Wl,--max-memory=131072 \
 vendor/peter-brown-dazzle-dash/dazzle-glasswind.cpp -o "$OUT"
