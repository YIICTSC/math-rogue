#!/bin/sh
set -eu
out="${1:-public/arcade/linked-notch-record-race/core.wasm}"
if [ "${NOTCH_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-linked-notch/notch.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=notch_begin -Wl,--export=notch_tick -Wl,--export=notch_get -Wl,--strip-all vendor/learning-rogue-linked-notch/notch.c -o "$out"
fi
