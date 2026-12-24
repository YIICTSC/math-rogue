#!/bin/sh
set -eu
out="${1:-public/arcade/prism-ball-lab/core.wasm}"
if [ "${PRISM_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-prism-ball/prism.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=prism_begin -Wl,--export=prism_tick -Wl,--export=prism_get -Wl,--strip-all vendor/learning-rogue-prism-ball/prism.c -o "$out"
fi
