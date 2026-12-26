#!/bin/sh
set -eu
out="${1:-public/arcade/two-stage-lab-contest/core.wasm}"
if [ "${LAB_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-two-stage-lab/lab.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=lab_begin -Wl,--export=lab_tick -Wl,--export=lab_get -Wl,--export=lab_restore -Wl,--strip-all vendor/learning-rogue-two-stage-lab/lab.c -o "$out"
fi
