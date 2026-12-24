#!/bin/sh
set -eu
out="${1:-public/arcade/keyway-archive/core.wasm}"
if [ "${KEYWAY_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-keyway/keyway.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=keyway_begin -Wl,--export=keyway_tick -Wl,--export=keyway_get -Wl,--strip-all vendor/learning-rogue-keyway/keyway.c -o "$out"
fi
