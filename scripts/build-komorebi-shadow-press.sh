#!/bin/sh
set -eu
src=vendor/thysell-shadow-scope
out=$1
if [ "${SHADOW_NATIVE:-0}" = 1 ]; then
  clang++ -std=c++17 -O2 "$src/press.cpp" "$src/native.cpp" -o "$out"
else
  clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=press_begin -Wl,--export=press_tick \
    -Wl,--export=press_get "$src/press.cpp" -o "$out"
fi
