#!/bin/sh
set -eu
out="${1:-public/arcade/knight-caravan-crossing/core.wasm}"
if [ "${CARAVAN_NATIVE:-0}" = 1 ]; then
  ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror -DCARAVAN_NATIVE vendor/learning-rogue-knight-caravan/caravan.c -o "$out"
else
  ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=caravan_begin -Wl,--export=caravan_step -Wl,--export=caravan_get -Wl,--strip-all vendor/learning-rogue-knight-caravan/caravan.c -o "$out"
fi
