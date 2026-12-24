#!/usr/bin/env sh
set -eu
out="${1:-public/arcade/microcheckers-crown-path/core.wasm}"
src=vendor/learning-rogue-microcheckers-crown-path/crown.cpp
if [ "${CROWN_NATIVE:-0}" = 1 ]; then
 "${CXX:-clang++-19}" -std=c++17 -O2 -Wall -Wextra "$src" vendor/learning-rogue-microcheckers-crown-path/trace.cpp -o "$out"
else
 "${CROWN_CLANG:-clang++-19}" --target=wasm32 -std=c++17 -Oz -nostdlib -fno-builtin -fno-exceptions -fno-rtti -Wl,--no-entry,--strip-all,--export=crown_begin,--export=crown_step,--export=crown_end,--export=crown_get,-z,stack-size=131072 "$src" -o "$out"
fi
