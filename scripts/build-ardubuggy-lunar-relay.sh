#!/bin/sh
set -eu
OUT="${1:-public/arcade/ardubuggy-lunar-relay/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++-18}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=ab_reset -Wl,--export=ab_tick -Wl,--export=ab_release -Wl,--export=ab_read \
 -Wl,--initial-memory=131072 -Wl,--max-memory=131072 vendor/nononano-ardubuggy/lunar-relay.cpp -o "$OUT"
