#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/pawn-path/core.wasm}
adapter=vendor/pawn-path-web/adapter.cpp
if [ "${PAWN_NATIVE:-0}" = 1 ]; then
  "${CXX:-c++}" -std=c++20 -O2 "$adapter" vendor/pawn-path-web/parity.cpp -o "$out"
else
  "${CLANGXX:-clang++}" --target=wasm32 -std=c++20 -Oz -fno-exceptions -fno-rtti -fno-builtin -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=pp_boot -Wl,--export=pp_tick -Wl,--export=pp_read "$adapter" -o "$out"
fi
