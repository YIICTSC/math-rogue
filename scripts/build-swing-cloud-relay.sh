#!/bin/sh
set -eu
OUT=${1:-public/arcade/swing-cloud-relay/core.wasm}
SRC=vendor/learning-rogue-swing-cloud-relay
if [ "${SWING_NATIVE:-0}" = 1 ]; then
  ${CC:-cc} -std=c11 -O2 -Wall -Wextra "$SRC/swing.c" "$SRC/native.c" -o "$OUT"
else
  ${CLANG:-clang-19} --target=wasm32 -O2 -fno-builtin -nostdlib -Wall -Wextra -Wl,--no-entry -Wl,--export=swing_begin -Wl,--export=swing_tick -Wl,--export=swing_get -Wl,--strip-all "$SRC/swing.c" -o "$OUT"
fi
