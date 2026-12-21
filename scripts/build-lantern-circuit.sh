#!/bin/sh
set -eu
src=vendor/wvillanueva-lantern
out=$1
if [ "${LANTERN_NATIVE:-0}" = 1 ]; then
  clang++ -std=c++17 -O2 "$src/lantern.cpp" "$src/native.cpp" -o "$out"
else
  clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=lantern_begin -Wl,--export=lantern_tick \
    -Wl,--export=lantern_get "$src/lantern.cpp" -o "$out"
fi
