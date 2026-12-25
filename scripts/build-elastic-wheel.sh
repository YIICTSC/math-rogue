#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
src=vendor/learning-rogue-elastic-wheel
if [ "${WHEEL_NATIVE:-0}" = 1 ]; then
  : "${1:?native output required}"
  "${CC:-cc}" -std=c11 -O2 -Wall -Wextra -Werror -Wno-misleading-indentation "$src/wheel.c" "$src/native.c" -o "$1"
else
  out=${1:-public/arcade/elastic-wheel-lab/core.wasm}
  "${CLANG:-clang-19}" --target=wasm32 -std=c11 -O2 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--export=wheel_begin -Wl,--export=wheel_tick -Wl,--export=wheel_get -Wl,--strip-all "$src/wheel.c" -o "$out"
fi
