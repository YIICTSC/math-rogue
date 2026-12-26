#!/bin/sh
set -eu
src=vendor/learning-rogue-specimen-hoist-workshop/hoist.c
out=${1:-public/arcade/specimen-hoist-workshop/core.wasm}
if [ "${HOIST_NATIVE:-0}" = 1 ]; then
  "${CC:-cc}" -std=c17 -O2 -Wall -Wextra -Werror -DNATIVE_TRACE "$src" -o "$out"
else
  "${CLANG:-clang-19}" --target=wasm32 -std=c17 -Oz -ffreestanding -fno-builtin -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=hoist_begin -Wl,--export=hoist_tick -Wl,--export=hoist_get -Wl,--export=hoist_sample "$src" -o "$out"
fi
