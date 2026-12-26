#!/bin/sh
set -eu
out="${1:-public/arcade/stair-carry-workshop/core.wasm}"
if [ "${CARRY_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror -Wno-misleading-indentation vendor/learning-rogue-stair-carry/carry.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=carry_begin -Wl,--export=carry_tick -Wl,--export=carry_get -Wl,--strip-all vendor/learning-rogue-stair-carry/carry.c -o "$out"
fi
