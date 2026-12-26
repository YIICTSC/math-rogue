#!/bin/sh
set -eu
out="${1:-public/arcade/soil-link-survey/core.wasm}"
if [ "${SOIL_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror -Wno-misleading-indentation vendor/learning-rogue-soil-link-survey/soil.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=soil_begin -Wl,--export=soil_tick -Wl,--export=soil_get -Wl,--export=soil_restore_begin -Wl,--export=soil_restore_cell -Wl,--export=soil_restore_finish -Wl,--strip-all vendor/learning-rogue-soil-link-survey/soil.c -o "$out"
fi
