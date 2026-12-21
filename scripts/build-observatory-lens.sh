#!/bin/sh
set -eu
src=vendor/noobgeek-observatory-scope
out=$1
if [ "${LENS_NATIVE:-0}" = 1 ]; then
  clang++ -std=c++17 -O2 "$src/lens.cpp" "$src/native.cpp" -o "$out"
else
  clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=lens_begin -Wl,--export=lens_tick \
    -Wl,--export=lens_cancel -Wl,--export=lens_get "$src/lens.cpp" -o "$out"
fi
