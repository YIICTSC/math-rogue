#!/bin/sh
set -eu
src=vendor/learning-rogue-restoring-floor-courier/floor.c
out=${1:-public/arcade/restoring-floor-courier/core.wasm}
if [ "${FLOOR_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c17 -O2 -Wall -Wextra -Werror -DNATIVE_TRACE "$src" -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -std=c17 -Oz -ffreestanding -fno-builtin -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=floor_begin -Wl,--export=floor_tick -Wl,--export=floor_get -Wl,--export=floor_cell -Wl,--export=floor_marker "$src" -o "$out"
fi
