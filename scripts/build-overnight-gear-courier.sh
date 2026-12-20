#!/bin/sh
set -eu
src=vendor/ppot-road-trip-scope
out=$1
if [ "${COURIER_NATIVE:-0}" = 1 ]; then
  clang++ -std=c++17 -O2 "$src/dawn.cpp" "$src/native.cpp" -o "$out"
else
  clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=dawn_begin -Wl,--export=dawn_tick \
    -Wl,--export=dawn_get "$src/dawn.cpp" -o "$out"
fi
