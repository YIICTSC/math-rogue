#!/bin/sh
set -eu
src=vendor/mrblinky-frostglass
out=$1
if [ "${FROST_NATIVE:-0}" = 1 ]; then
  clang++ -std=c++17 -O2 "$src/frost.cpp" "$src/native.cpp" -o "$out"
else
  clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=frost_begin -Wl,--export=frost_tick \
    -Wl,--export=frost_get -Wl,--export=frost_tile "$src/frost.cpp" -o "$out"
fi
