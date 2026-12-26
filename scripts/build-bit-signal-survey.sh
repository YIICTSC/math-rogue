#!/usr/bin/env sh
set -eu
out="${1:-public/arcade/bit-signal-survey/core.wasm}"
src=vendor/learning-rogue-bit-signal-survey/bit.cpp
if [ "${BIT_NATIVE:-0}" = 1 ]; then
  "${CXX:-clang++-19}" -std=c++17 -O2 -Wall -Wextra "$src" vendor/learning-rogue-bit-signal-survey/trace.cpp -o "$out"
else
  "${BIT_CLANG:-clang++-19}" --target=wasm32 -std=c++17 -Oz -nostdlib -fno-builtin -fno-exceptions -fno-rtti -Wl,--no-entry,--strip-all,--export=bit_begin,--export=bit_step,--export=bit_end,--export=bit_restore,--export=bit_get,-z,stack-size=32768 "$src" -o "$out"
fi
