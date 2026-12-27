#!/bin/sh
set -eu
out=${1:-public/arcade/three-line-marker-court/core.wasm}
src=vendor/learning-rogue-marker-court/court.c
if [ "${COURT_NATIVE:-0}" = 1 ]; then
  ${CC:-cc} -std=c11 -O2 -Wall -Wextra -Werror -Wno-misleading-indentation -DCOURT_NATIVE "$src" -o "$out"
else
  "${CLANG:-clang-19}" --target=wasm32 -O2 -std=c11 -Wall -Wextra -Werror -Wno-misleading-indentation -ffreestanding -fno-builtin -nostdlib "$src" -Wl,--no-entry -Wl,--export-all -Wl,--strip-all -Wl,--initial-memory=131072 -o "$out"
fi
