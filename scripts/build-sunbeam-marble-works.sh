#!/bin/sh
set -eu
s=vendor/jaychugstein-marble-works
if [ "${MARBLE_NATIVE:-0}" = 1 ]; then
  clang++ -std=c++17 -O2 "$s/core.cpp" "$s/native.cpp" -o "$1"
else
  clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=marble_begin -Wl,--export=marble_tick -Wl,--export=marble_get "$s/core.cpp" -o "$1"
fi
