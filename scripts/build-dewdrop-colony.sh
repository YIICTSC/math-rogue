#!/bin/sh
set -eu
out="${1:-public/arcade/dewdrop-colony/core.wasm}"
if [ "${DEW_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-dewdrop-colony/dew.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=dew_begin -Wl,--export=dew_tick -Wl,--export=dew_get -Wl,--strip-all vendor/learning-rogue-dewdrop-colony/dew.c -o "$out"
fi
