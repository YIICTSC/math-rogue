#!/bin/sh
set -eu
out="${1:-public/arcade/size-matters-area-studio/core.wasm}"
if [ "${SIZE_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-size-matters-area/area.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=area_begin -Wl,--export=area_tick -Wl,--export=area_get -Wl,--strip-all vendor/learning-rogue-size-matters-area/area.c -o "$out"
fi
