#!/bin/sh
set -eu
out="${1:-public/arcade/trolley-brake-trial/core.wasm}"
src=vendor/learning-rogue-trolley-brake-trial
if [ "${TROLLEY_NATIVE:-0}" = 1 ]; then
  ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror "$src/trolley.c" "$src/native.c" -o "$out"
else
  ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wall -Wextra -Werror -Wl,--no-entry -Wl,--export=trolley_begin -Wl,--export=trolley_tick -Wl,--export=trolley_get -Wl,--strip-all "$src/trolley.c" -o "$out"
fi
