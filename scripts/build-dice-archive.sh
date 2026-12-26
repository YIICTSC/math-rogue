#!/bin/sh
set -eu
out="${1:-public/arcade/dice-stack-archive/core.wasm}"
if [ "${DICE_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror -Wno-misleading-indentation vendor/learning-rogue-dice-archive/dice.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=dice_begin -Wl,--export=dice_tick -Wl,--export=dice_get -Wl,--export=dice_restore_begin -Wl,--export=dice_restore_row -Wl,--export=dice_restore_finish -Wl,--strip-all vendor/learning-rogue-dice-archive/dice.c -o "$out"
fi
