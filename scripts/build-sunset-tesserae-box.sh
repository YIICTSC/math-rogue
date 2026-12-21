#!/bin/sh
set -eu
s=vendor/obono-sunset-tesserae
if [ "${SUNSET_NATIVE:-0}" = 1 ]; then
  clang++ -std=c++17 -O2 "$s/core.cpp" "$s/native.cpp" -o "$1"
else
  clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=sunset_begin -Wl,--export=sunset_tick -Wl,--export=sunset_get "$s/core.cpp" -o "$1"
fi
