#!/bin/sh
set -eu
src=vendor/learning-rogue-bounce-observatory/bounce.c
out=${1:?output path required}
if [ "${BOUNCE_NATIVE:-0}" = 1 ]; then
  "${CC:-cc}" -std=c99 -O2 -Wall -Wextra -Werror -DBOUNCE_NATIVE "$src" -o "$out"
else
  "${CLANG:-clang-19}" --target=wasm32 -std=c99 -O2 -nostdlib -fno-builtin -Wall -Wextra -Werror \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=bounce_begin -Wl,--export=bounce_tick \
    -Wl,--export=bounce_get -Wl,--export-memory "$src" -o "$out"
fi
