#!/bin/sh
set -eu
s=vendor/ppot-dusk-aviary
if [ "${AVIARY_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/aviary.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=aviary_begin -Wl,--export=aviary_tick -Wl,--export=aviary_get "$s/aviary.cpp" -o "$1"
fi
