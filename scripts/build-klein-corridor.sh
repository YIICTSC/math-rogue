#!/bin/sh
set -eu
out=${1:-public/arcade/klein-corridor-trail/core.wasm}
src=vendor/learning-rogue-klein-corridor
mkdir -p "$(dirname "$out")"
if [ "${KLEIN_NATIVE:-0}" = 1 ]; then
  "${CC:-cc}" -std=c99 -O2 -Wall -Wextra -Werror "$src/klein.c" "$src/native.c" -o "$out"
else
  "${CLANG:-clang-19}" --target=wasm32 -std=c99 -O2 -ffreestanding -fno-builtin -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=klein_begin -Wl,--export=klein_tick -Wl,--export=klein_get \
    "$src/klein.c" -o "$out"
fi
