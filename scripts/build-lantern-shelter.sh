#!/bin/sh
set -eu
src=vendor/learning-rogue-lantern-shelter/shelter.c
out=${1:?output path required}
if [ "${LANTERN_NATIVE:-0}" = 1 ]; then
  "${CC:-cc}" -std=c99 -O2 -Wall -Wextra -Werror -DLANTERN_NATIVE "$src" -o "$out"
else
  "${CLANG:-clang-19}" --target=wasm32 -std=c99 -O2 -nostdlib -fno-builtin -Wall -Wextra -Werror \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=lantern_begin -Wl,--export=lantern_tick \
    -Wl,--export=lantern_get -Wl,--export-memory "$src" -o "$out"
fi
