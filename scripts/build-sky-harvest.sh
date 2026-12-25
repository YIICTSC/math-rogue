#!/bin/sh
set -eu
out="${1:-public/arcade/sky-harvest/core.wasm}"
if [ "${HARVEST_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-sky-harvest/sky_harvest.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=harvest_begin -Wl,--export=harvest_tick -Wl,--export=harvest_get -Wl,--strip-all vendor/learning-rogue-sky-harvest/sky_harvest.c -o "$out"
fi
