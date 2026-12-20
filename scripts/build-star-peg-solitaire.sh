#!/bin/sh
set -eu
OUT="${1:-public/arcade/star-peg-solitaire/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=peg_reset -Wl,--export=peg_tick -Wl,--export=peg_release \
 -Wl,--export=peg_read -Wl,--initial-memory=131072 -Wl,--max-memory=131072 \
 vendor/frank-van-de-ven-peg-solitaire/peg-solitaire.cpp -o "$OUT"
