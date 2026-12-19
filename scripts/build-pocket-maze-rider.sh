#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/maze-rider/core.wasm}
src=vendor/maze-rider-web/adapter.cpp
if [ "${MAZE_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -std=c++20 -O2 "$src" vendor/maze-rider-web/parity.cpp -o "$out"
else
 "${CLANGXX:-clang++}" --target=wasm32 -std=c++20 -Oz -fno-exceptions -fno-rtti -fno-builtin -nostdlib \
   -Wl,--no-entry -Wl,--strip-all -Wl,--export=mr_boot -Wl,--export=mr_start -Wl,--export=mr_tick -Wl,--export=mr_read "$src" -o "$out"
fi
