#!/bin/sh
set -eu
out="${1:-public/arcade/crate-terrace-workshop/core.wasm}"
if [ "${TERRACE_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-crate-terrace/terrace.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=terrace_begin -Wl,--export=terrace_step -Wl,--export=terrace_get -Wl,--strip-all vendor/learning-rogue-crate-terrace/terrace.c -o "$out"
fi
