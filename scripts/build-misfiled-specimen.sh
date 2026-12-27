#!/bin/sh
set -eu
out="${1:-public/arcade/misfiled-specimen-recovery/core.wasm}"
src=vendor/learning-rogue-misfiled-specimen
if [ "${SPECIMEN_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror "$src/specimen.c" "$src/native.c" -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wall -Wextra -Werror -Wl,--no-entry -Wl,--export=specimen_begin -Wl,--export=specimen_act -Wl,--export=specimen_tick -Wl,--export=specimen_get -Wl,--strip-all "$src/specimen.c" -o "$out"
fi
