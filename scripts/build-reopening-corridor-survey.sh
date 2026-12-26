#!/bin/sh
set -eu
out="${1:-public/arcade/reopening-corridor-survey/core.wasm}"
if [ "${FOLD_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-reopening-corridor/fold.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=fold_begin -Wl,--export=fold_tick -Wl,--export=fold_get -Wl,--strip-all vendor/learning-rogue-reopening-corridor/fold.c -o "$out"
fi
