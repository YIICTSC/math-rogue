#!/bin/sh
set -eu
src=vendor/learning-rogue-wall-latch-survey/wall.c
out=${1:-public/arcade/wall-latch-survey/core.wasm}
if [ "${WALL_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c17 -O2 -Wall -Wextra -Werror -DNATIVE_TRACE "$src" -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -std=c17 -Oz -ffreestanding -fno-builtin -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=wall_begin -Wl,--export=wall_tick -Wl,--export=wall_get "$src" -o "$out"
fi
