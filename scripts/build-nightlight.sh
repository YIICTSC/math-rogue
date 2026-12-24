#!/bin/sh
set -eu
out="${1:-public/arcade/nightlight-inspection/core.wasm}"
if [ "${NIGHTLIGHT_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-nightlight/nightlight.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=nightlight_begin -Wl,--export=nightlight_step -Wl,--export=nightlight_get -Wl,--strip-all vendor/learning-rogue-nightlight/nightlight.c -o "$out"
fi
