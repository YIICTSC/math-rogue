#!/bin/sh
set -eu
out="${1:-public/arcade/tri-form-relay/core.wasm}"
if [ "${TRIFORM_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-triform/triform.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=triform_begin -Wl,--export=triform_tick -Wl,--export=triform_get -Wl,--strip-all vendor/learning-rogue-triform/triform.c -o "$out"
fi
