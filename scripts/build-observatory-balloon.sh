#!/bin/sh
set -eu
out="${1:-public/arcade/observatory-balloon/core.wasm}"
if [ "${BALLOON_NATIVE:-0}" = 1 ]; then
  ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-observatory-balloon/balloon.c -o "$out"
else
  ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=balloon_begin -Wl,--export=balloon_tick -Wl,--export=balloon_get -Wl,--strip-all vendor/learning-rogue-observatory-balloon/balloon.c -o "$out"
fi
