#!/bin/sh
set -eu
out="${1:-public/arcade/perimeter-envelope-archive/core.wasm}"
src=vendor/learning-rogue-perimeter-envelope
if [ "${ENVELOPE_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror "$src/envelope.c" "$src/native.c" -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wall -Wextra -Werror -Wl,--no-entry -Wl,--export=envelope_begin -Wl,--export=envelope_act -Wl,--export=envelope_tick -Wl,--export=envelope_get -Wl,--strip-all "$src/envelope.c" -o "$out"
fi
