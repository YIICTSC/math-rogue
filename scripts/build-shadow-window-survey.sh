#!/bin/sh
set -eu
CXX=${CXX:-clang++-18}
OUT=${1:-public/arcade/shadow-window-survey/core.wasm}
SRC=native-arcade/shadow-window-survey/core.cpp
if [ "${SHADOW_NATIVE:-0}" = 1 ]; then
 "$CXX" -std=c++17 -Wall -Wextra -Werror -O2 -DSHADOW_NATIVE "$SRC" -o "$OUT"
else
 "$CXX" --target=wasm32 -std=c++17 -Wall -Wextra -Werror -Oz -fno-exceptions -fno-rtti -nostdlib "$SRC" -Wl,--no-entry,--strip-all,--export=shadow_begin,--export=shadow_tick,--export=shadow_get -o "$OUT"
fi
