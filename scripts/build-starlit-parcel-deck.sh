#!/bin/sh
set -eu
s=vendor/eried-starlit-crossing
if [ "${PARCEL_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/parcel.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
  -Wl,--no-entry -Wl,--strip-all -Wl,--export=parcel_begin -Wl,--export=parcel_tick -Wl,--export=parcel_get "$s/parcel.cpp" -o "$1"
fi
