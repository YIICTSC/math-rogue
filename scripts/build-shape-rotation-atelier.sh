#!/bin/sh
set -eu
out="${1:-public/arcade/shape-rotation-atelier/core.wasm}"
if [ "${SHAPE_NATIVE:-0}" = 1 ]; then
  ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-shape-rotation-atelier/shape.c -o "$out"
else
  ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=shape_begin -Wl,--export=shape_press -Wl,--export=shape_get -Wl,--strip-all vendor/learning-rogue-shape-rotation-atelier/shape.c -o "$out"
fi
