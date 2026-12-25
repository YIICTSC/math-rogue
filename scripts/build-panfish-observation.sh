#!/bin/sh
set -eu
out="${1:-public/arcade/panfish-observation-tank/core.wasm}"
if [ "${PANFISH_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-panfish-observation/panfish.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=panfish_begin -Wl,--export=panfish_tick -Wl,--export=panfish_get -Wl,--strip-all vendor/learning-rogue-panfish-observation/panfish.c -o "$out"
fi
