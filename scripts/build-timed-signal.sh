#!/bin/sh
set -eu
out="${1:-public/arcade/timed-signal-junction/core.wasm}"
if [ "${SIGNAL_NATIVE:-0}" = 1 ]; then
 ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror vendor/learning-rogue-timed-signal/signal.c -o "$out"
else
 ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wl,--no-entry -Wl,--export=signal_begin -Wl,--export=signal_tick -Wl,--export=signal_get -Wl,--strip-all vendor/learning-rogue-timed-signal/signal.c -o "$out"
fi
