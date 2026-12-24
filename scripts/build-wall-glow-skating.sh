#!/usr/bin/env sh
set -eu
out="${1:-public/arcade/wall-glow-skating/core.wasm}"
src=vendor/learning-rogue-wall-glow-skating/skate.cpp
if [ "${SKATE_NATIVE:-0}" = 1 ]; then
 "${CXX:-clang++-19}" -std=c++17 -O2 "$src" vendor/learning-rogue-wall-glow-skating/trace.cpp -o "$out"
else
 "${SKATE_CLANG:-clang++-19}" --target=wasm32 -std=c++17 -Oz -nostdlib -fno-builtin -fno-exceptions -fno-rtti -Wl,--no-entry,--strip-all,--export=skate_begin,--export=skate_end,--export=skate_step,--export=skate_get "$src" -o "$out"
fi
