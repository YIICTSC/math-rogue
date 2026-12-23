#!/usr/bin/env sh
set -eu
out="${1:-public/arcade/art-supply-lot/core.wasm}"
src=vendor/learning-rogue-art-supply-lot/art_supply_lot.cpp
if [ "${LOT_NATIVE:-0}" = 1 ]; then
  "${CXX:-clang++-19}" -std=c++17 -O2 "$src" vendor/learning-rogue-art-supply-lot/lot_trace.cpp -o "$out"
else
  "${LOT_CLANG:-clang++-19}" --target=wasm32 -std=c++17 -Oz -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
    -Wl,--no-entry,--strip-all,--export=lot_begin,--export=lot_tick,--export=lot_get,--export=lot_timeout -o "$out" "$src"
fi
