#!/bin/sh
set -eu
out="${1:-public/arcade/hidden-shape-match/core.wasm}"
src=vendor/learning-rogue-hidden-shape
if [ "${SHAPE_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror "$src/shape.c" "$src/native.c" -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wall -Wextra -Werror -Wl,--no-entry -Wl,--export=shape_begin -Wl,--export=shape_act -Wl,--export=shape_tick -Wl,--export=shape_get -Wl,--strip-all "$src/shape.c" -o "$out"
fi
