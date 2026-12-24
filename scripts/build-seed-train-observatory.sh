#!/bin/sh
set -eu
src=vendor/learning-rogue-seed-train-observatory/observatory.c
out=${1:?output path required}
if [ "${SEED_NATIVE:-0}" = 1 ]; then
  "${CC:-cc}" -std=c99 -O2 -Wall -Wextra -Werror -DSEED_NATIVE "$src" -o "$out"
else
  "${CLANG:-clang-19}" --target=wasm32 -std=c99 -O2 -nostdlib -fno-builtin -Wall -Wextra -Werror \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=seed_begin -Wl,--export=seed_tick \
    -Wl,--export=seed_get -Wl,--export-memory "$src" -o "$out"
fi
