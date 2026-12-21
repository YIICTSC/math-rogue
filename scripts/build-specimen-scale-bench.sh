#!/bin/sh
set -eu
s=vendor/falgout-specimen-scale
if [ "${SCALE_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/scale.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=scale_begin -Wl,--export=scale_tick -Wl,--export=scale_get "$s/scale.cpp" -o "$1"
fi
