#!/bin/sh
set -eu
out="${1:-public/arcade/crystal-drift/core.wasm}"
if [ "${DRIFT_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-crystal-drift/drift.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=drift_begin -Wl,--export=drift_tick -Wl,--export=drift_get -Wl,--strip-all vendor/learning-rogue-crystal-drift/drift.c -o "$out"
fi
