#!/bin/sh
set -eu
s=vendor/fven-split-footwork
if [ "${FOOTWORK_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/footwork.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=footwork_begin -Wl,--export=footwork_tick -Wl,--export=footwork_get "$s/footwork.cpp" -o "$1"
fi
