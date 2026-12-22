#!/bin/sh
set -eu
CXX=${CXX:-clang++-18}
OUT=${1:-public/arcade/campus-cart-survey/core.wasm}
SRC=native-arcade/campus-cart-survey/core.cpp
if [ "${CART_NATIVE:-0}" = 1 ]; then
 "$CXX" -std=c++17 -Wall -Wextra -Werror -O2 -DCART_NATIVE "$SRC" -o "$OUT"
else
 "$CXX" --target=wasm32 -std=c++17 -Wall -Wextra -Werror -Oz -fno-exceptions -fno-rtti -nostdlib "$SRC" -Wl,--no-entry,--strip-all,--export=cart_begin,--export=cart_tick,--export=cart_get -o "$OUT"
fi
