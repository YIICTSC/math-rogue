#!/bin/sh
set -eu
base=vendor/learning-rogue-bridge-builder-skyway
out="$1"
if [ "${BRIDGE_NATIVE:-0}" = 1 ]; then
  clang++-19 -std=c++17 -O2 "$base/core.cpp" "$base/native.cpp" -o "$out"
else
  clang++-19 --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-exceptions -fno-rtti -fno-ident -nostdlib \
    -Wl,--no-entry,--strip-all,--export=bridge_begin,--export=bridge_tick,--export=bridge_get "$base/core.cpp" -o "$out"
fi
