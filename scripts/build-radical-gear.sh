#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
src=vendor/learning-rogue-radical-gear
if [ "${RADICAL_NATIVE:-0}" = 1 ]; then
  : "${1:?native output required}"
  "${CC:-cc}" -std=c11 -O2 -Wall -Wextra -Werror -Wno-misleading-indentation "$src/radical.c" "$src/native.c" -o "$1"
else
  out=${1:-public/arcade/radical-gear-workshop/core.wasm}
  "${CLANG:-clang-19}" --target=wasm32 -std=c11 -O2 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--export=radical_begin -Wl,--export=radical_tick -Wl,--export=radical_get -Wl,--strip-all "$src/radical.c" -o "$out"
fi
