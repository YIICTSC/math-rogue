#!/bin/sh
set -eu
base=vendor/learning-rogue-jumping-jack-windgate
out="$1"
if [ "${TOWER_NATIVE:-0}" = 1 ]; then
 clang++-19 -std=c++17 -O2 "$base/core.cpp" "$base/native.cpp" -o "$out"
else
 clang++-19 --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-exceptions -fno-rtti -fno-ident -fno-builtin -nostdlib \
 -Wl,--no-entry,--strip-all,--export=tower_begin,--export=tower_tick,--export=tower_get "$base/core.cpp" -o "$out"
fi
