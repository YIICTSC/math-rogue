#!/usr/bin/env sh
set -eu
out="${1:-public/arcade/keykat-it-uptime-desk/core.wasm}"
src=vendor/learning-rogue-keykat-it-uptime-desk/uptime.c
if [ "${UPTIME_NATIVE:-0}" = 1 ]; then
 "${CC:-clang-19}" -std=c17 -O2 -Wall -Wextra -Werror "$src" vendor/learning-rogue-keykat-it-uptime-desk/trace.c -o "$out"
else
 "${UPTIME_CLANG:-clang-19}" --target=wasm32 -std=c17 -Oz -nostdlib -fno-builtin -Wl,--no-entry,--strip-all,--export=uptime_begin,--export=uptime_tick,--export=uptime_end,--export=uptime_get,-z,stack-size=65536 "$src" -o "$out"
fi
