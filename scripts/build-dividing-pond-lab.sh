#!/bin/sh
set -eu
src=vendor/learning-rogue-dividing-pond-lab/pond.c
out=${1:-public/arcade/dividing-pond-lab/core.wasm}
if [ "${POND_NATIVE:-0}" = 1 ]; then
  "${CC:-cc}" -std=c17 -O2 -Wall -Wextra -Werror -DNATIVE_TRACE "$src" -o "$out"
else
  "${CLANG:-clang-19}" --target=wasm32 -std=c17 -Oz -ffreestanding -fno-builtin -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=pond_begin -Wl,--export=pond_tick -Wl,--export=pond_get -Wl,--export=pond_cell -Wl,--export=pond_bead "$src" -o "$out"
fi
