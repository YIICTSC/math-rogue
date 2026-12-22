#!/bin/sh
set -eu
CXX=${CXX:-clang++-18}
OUT=${1:-public/arcade/trait-sorting-desk/core.wasm}
SRC=native-arcade/trait-sorting-desk/core.cpp
if [ "${TRAIT_NATIVE:-0}" = 1 ]; then
 "$CXX" -std=c++17 -Wall -Wextra -Werror -O2 -DTRAIT_NATIVE "$SRC" -o "$OUT"
else
 "$CXX" --target=wasm32 -std=c++17 -Wall -Wextra -Werror -Oz -fno-exceptions -fno-rtti -nostdlib "$SRC" -Wl,--no-entry,--strip-all,--export=trait_begin,--export=trait_tick,--export=trait_get -o "$OUT"
fi
