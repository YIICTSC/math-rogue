#!/bin/sh
set -eu
out="${1:-public/arcade/wind-sway-tower-lab/core.wasm}"
src=vendor/learning-rogue-wind-sway/wind.c
if [ "${WIND_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c11 -O2 -Wall -Wextra -Werror "$src" vendor/learning-rogue-wind-sway/native.c -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -std=c11 -Oz -ffreestanding -fno-builtin -nostdlib "$src" -Wl,--no-entry -Wl,--export=wind_begin -Wl,--export=wind_tick -Wl,--export=wind_get -Wl,--strip-all -o "$out"
fi
