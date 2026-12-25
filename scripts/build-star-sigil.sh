#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
src=vendor/learning-rogue-star-sigil
if [ "${SIGIL_NATIVE:-0}" = 1 ]; then
  : "${1:?native output required}"
  "${CC:-cc}" -std=c11 -O2 -Wall -Wextra -Werror -Wno-misleading-indentation "$src/sigil.c" "$src/native.c" -o "$1"
else
  out=${1:-public/arcade/star-sigil-atelier/core.wasm}
  "${CLANG:-clang-19}" --target=wasm32 -std=c11 -O2 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--export=sigil_begin -Wl,--export=sigil_tick -Wl,--export=sigil_get -Wl,--strip-all "$src/sigil.c" -o "$out"
fi
