#!/bin/sh
set -eu
base=vendor/learning-rogue-banana-reaper-orchard-bell
out="$1"
if [ "${REAPER_NATIVE:-0}" = 1 ]; then
 clang++-19 -std=c++17 -O2 "$base/core.cpp" "$base/native.cpp" -o "$out"
else
 clang++-19 --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-exceptions -fno-rtti -fno-ident -fno-builtin -nostdlib \
 -Wl,--no-entry,--strip-all,--export=reaper_begin,--export=reaper_tick,--export=reaper_get "$base/core.cpp" -o "$out"
fi
