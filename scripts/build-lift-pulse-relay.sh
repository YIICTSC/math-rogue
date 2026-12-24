#!/bin/sh
set -eu
src=vendor/learning-rogue-lift-pulse-relay/relay.c
out=${1:?output path required}
if [ "${RELAY_NATIVE:-0}" = 1 ]; then
  "${CC:-cc}" -std=c99 -O2 -Wall -Wextra -Werror -DRELAY_NATIVE "$src" -o "$out"
else
  "${CLANG:-clang-19}" --target=wasm32 -std=c99 -O2 -nostdlib -fno-builtin -Wall -Wextra -Werror \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=relay_begin -Wl,--export=relay_tick \
    -Wl,--export=relay_get -Wl,--export-memory "$src" -o "$out"
fi
