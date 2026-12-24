#!/bin/sh
set -eu
base=vendor/learning-rogue-tictaccurly-star-lines
out="$1"
if [ "${CURLY_NATIVE:-0}" = 1 ]; then
  clang++-19 -std=c++17 -O2 "$base/core.cpp" "$base/native.cpp" -o "$out"
else
  clang++-19 --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-exceptions -fno-rtti -fno-ident -nostdlib \
    -Wl,--no-entry,--strip-all,--export=curly_begin,--export=curly_key,--export=curly_tick,--export=curly_get "$base/core.cpp" -o "$out"
fi
