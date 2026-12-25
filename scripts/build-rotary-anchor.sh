#!/bin/sh
set -eu
out="${1:-public/arcade/pin-climb-rotary-anchor/core.wasm}"
if [ "${ROTARY_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-rotary-anchor/rotary.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=rotary_begin -Wl,--export=rotary_tick -Wl,--export=rotary_get -Wl,--export=rotary_quiesce -Wl,--strip-all vendor/learning-rogue-rotary-anchor/rotary.c -o "$out"
fi
