#!/bin/sh
set -eu
out="${1:-public/arcade/quick-buzz-quiz-meet/core.wasm}"
if [ "${BUZZ_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-quick-buzz/buzz.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=buzz_begin -Wl,--export=buzz_tick -Wl,--export=buzz_get -Wl,--export=buzz_restore -Wl,--strip-all vendor/learning-rogue-quick-buzz/buzz.c -o "$out"
fi
