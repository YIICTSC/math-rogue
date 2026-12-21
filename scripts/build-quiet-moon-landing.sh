#!/bin/sh
set -eu
s=vendor/williams-quiet-moon
if [ "${MOON_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/moon.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
  -Wl,--no-entry -Wl,--strip-all -Wl,--export=moon_begin -Wl,--export=moon_tick -Wl,--export=moon_get "$s/moon.cpp" -o "$1"
fi
