#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/rooftop-rescue/core.wasm}
adapter=vendor/rooftop-rescue-web/adapter.cpp
if [ "${ROOF_NATIVE:-0}" = 1 ]; then
  "${CXX:-c++}" -std=c++20 -O2 "$adapter" vendor/rooftop-rescue-web/parity.cpp -o "$out"
else
  "${CLANGXX:-clang++}" --target=wasm32 -std=c++20 -Oz -fno-exceptions -fno-rtti -fno-builtin -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=rr_boot -Wl,--export=rr_start -Wl,--export=rr_end \
    -Wl,--export=rr_tick -Wl,--export=rr_read "$adapter" -o "$out"
fi
