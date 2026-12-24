#!/bin/sh
set -eu
out="${1:-public/arcade/seed-bounce-rescue/core.wasm}"
if [ "${SEED_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-seed-bounce/seed_bounce.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=seed_begin -Wl,--export=seed_tick -Wl,--export=seed_get -Wl,--strip-all vendor/learning-rogue-seed-bounce/seed_bounce.c -o "$out"
fi
