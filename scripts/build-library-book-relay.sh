#!/bin/sh
set -eu
out="${1:-public/arcade/library-book-relay/core.wasm}"
src=vendor/brian-smith-forest-trader-scope
if [ "${LIBRARY_NATIVE:-0}" = 1 ]; then
  "${CXX:-g++}" -std=c++17 -O2 "$src/library.cpp" "$src/native.cpp" -o "$out"
else
  "${WASM_CXX:-clang++-18}" --target=wasm32 -std=c++17 -Oz -nostdlib -ffreestanding -fno-exceptions -fno-rtti -Wl,--no-entry -Wl,--strip-all -Wl,--export=ll_start -Wl,--export=ll_cancel -Wl,--export=ll_tick -Wl,--export=ll_get -Wl,--export=ll_cell "$src/library.cpp" -o "$out"
fi
