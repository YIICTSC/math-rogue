#!/bin/sh
set -eu
src=vendor/phoboslab-acorn-scope
out=$1
if [ "${ACORN_NATIVE:-0}" = 1 ]; then
  clang++ -std=c++17 -O2 "$src/acorn.cpp" "$src/native.cpp" -o "$out"
else
  clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=acorn_begin -Wl,--export=acorn_tick \
    -Wl,--export=acorn_get "$src/acorn.cpp" -o "$out"
fi
