#!/bin/sh
set -eu
src=vendor/learning-rogue-hidden-glimmer-survey/glimmer.c
out=${1:-public/arcade/hidden-glimmer-survey/core.wasm}
if [ "${GLIMMER_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c17 -O2 -Wall -Wextra -Werror -DNATIVE_TRACE "$src" -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -std=c17 -Oz -ffreestanding -fno-builtin -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=glimmer_begin -Wl,--export=glimmer_tick -Wl,--export=glimmer_get "$src" -o "$out"
fi
