#!/bin/sh
set -eu
base=vendor/learning-rogue-single-ennead-starcard
out="$1"
if [ "${STAR_NATIVE:-0}" = 1 ]; then
  clang++-19 -std=c++17 -O2 "$base/core.cpp" "$base/native.cpp" -o "$out"
else
  clang++-19 --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-exceptions -fno-rtti -fno-ident -nostdlib \
    -Wl,--no-entry,--strip-all,--export=star_begin,--export=star_tick,--export=star_get "$base/core.cpp" -o "$out"
fi
