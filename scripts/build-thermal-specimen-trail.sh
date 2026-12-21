#!/bin/sh
set -eu
dir=vendor/supersolik-thermal-specimen
if [ "${THERMAL_NATIVE:-0}" = 1 ]; then
  "${CXX:-clang++}" -std=c++17 -O2 "$dir/core.cpp" "$dir/native.cpp" -o "$1"
else
  "${WASM_CXX:-clang++}" --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=thermal_begin -Wl,--export=thermal_tick -Wl,--export=thermal_get "$dir/core.cpp" -o "$1"
fi
