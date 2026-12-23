#!/usr/bin/env sh
set -eu
out="${1:-public/arcade/cloud-height-control/core.wasm}"
src=vendor/learning-rogue-cloud-height-control/height.cpp
if [ "${HEIGHT_NATIVE:-0}" = 1 ]; then
 "${CXX:-clang++-19}" -std=c++17 -O2 "$src" vendor/learning-rogue-cloud-height-control/trace.cpp -o "$out"
else
 "${HEIGHT_CLANG:-clang++-19}" --target=wasm32 -std=c++17 -Oz -nostdlib -fno-builtin -fno-exceptions -fno-rtti -Wl,--no-entry,--strip-all,--export=height_begin,--export=height_step,--export=height_end,--export=height_get "$src" -o "$out"
fi
