#!/bin/sh
set -eu
out="${1:-public/arcade/dot-count-mosaic/core.wasm}"
if [ "${MOSAIC_NATIVE:-0}" = 1 ]; then
  ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror -DMOSAIC_NATIVE vendor/learning-rogue-dot-mosaic/mosaic.c -o "$out"
else
  ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=mosaic_begin -Wl,--export=mosaic_step -Wl,--export=mosaic_get -Wl,--strip-all vendor/learning-rogue-dot-mosaic/mosaic.c -o "$out"
fi
