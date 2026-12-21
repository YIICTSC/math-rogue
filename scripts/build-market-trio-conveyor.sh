#!/bin/sh
set -eu
s=vendor/glitsch-market-trio
if [ "${TRIO_NATIVE:-0}" = 1 ]; then
  clang++ -std=c++17 -O2 "$s/core.cpp" "$s/native.cpp" -o "$1"
else
  clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=trio_begin -Wl,--export=trio_tick -Wl,--export=trio_get "$s/core.cpp" -o "$1"
fi
