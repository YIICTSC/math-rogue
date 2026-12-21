#!/bin/sh
set -eu
s=vendor/chugstein-panel-bowl
if [ "${BOWL_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/bowl.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=bowl_begin -Wl,--export=bowl_tick -Wl,--export=bowl_get "$s/bowl.cpp" -o "$1"
fi
