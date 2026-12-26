#!/bin/sh
set -eu
OUT=${1:-public/arcade/symmetry-ring-workshop/core.wasm}
SRC=vendor/learning-rogue-symmetry-ring-workshop
if [ "${RING_NATIVE:-0}" = 1 ];then
 ${CC:-cc} -std=c11 -O2 -Wall -Wextra "$SRC/ring.c" "$SRC/native.c" -o "$OUT"
else
 ${CLANG:-clang-19} --target=wasm32 -O2 -fno-builtin -nostdlib -Wall -Wextra -Wl,--no-entry -Wl,--export=ring_begin -Wl,--export=ring_tick -Wl,--export=ring_get -Wl,--strip-all "$SRC/ring.c" -o "$OUT"
fi
