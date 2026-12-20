#!/bin/sh
set -eu
OUT="${1:-public/arcade/trolly-fish-pilot/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=tc_reset -Wl,--export=tc_tick -Wl,--export=tc_release -Wl,--export=tc_read \
 -Wl,--initial-memory=131072 -Wl,--max-memory=131072 vendor/team-arg-trolly-fish/lantern-current.cpp -o "$OUT"
