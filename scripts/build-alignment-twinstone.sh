#!/bin/sh
set -eu
out="${1:-public/arcade/alignment-twinstone/core.wasm}"
if [ "${ALIGNMENT_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-alignment-twinstone/alignment.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=alignment_begin -Wl,--export=alignment_tick -Wl,--export=alignment_get -Wl,--strip-all vendor/learning-rogue-alignment-twinstone/alignment.c -o "$out"
fi
