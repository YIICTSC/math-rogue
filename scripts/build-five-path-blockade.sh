#!/usr/bin/env sh
set -eu
out="${1:-public/arcade/five-path-blockade/core.wasm}"
src=vendor/learning-rogue-five-path-blockade/five.cpp
if [ "${FIVE_NATIVE:-0}" = 1 ]; then
  "${CXX:-clang++-19}" -std=c++17 -O2 -Wall -Wextra "$src" vendor/learning-rogue-five-path-blockade/trace.cpp -o "$out"
else
  "${FIVE_CLANG:-clang++-19}" --target=wasm32 -std=c++17 -Oz -nostdlib -fno-builtin -fno-exceptions -fno-rtti -Wl,--no-entry,--strip-all,--export=five_begin,--export=five_step,--export=five_end,--export=five_restore,--export=five_get,-z,stack-size=32768 "$src" -o "$out"
fi
