#!/bin/sh
set -eu
here="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
out="${1:?output path}"
src="$here/vendor/learning-rogue-tres-number-tile-merge/core.cpp"
if [ "${TRES_NATIVE:-0}" = 1 ];then
  clang++-19 -std=c++17 -O2 -Wall -Wextra "$src" "$here/scripts/fixtures/tres-number-tile-native.cpp" -o "$out"
else
  clang++-19 --target=wasm32 -std=c++17 -Oz -nostdlib -fno-builtin -fno-exceptions -fno-rtti \
   -Wl,--no-entry -Wl,--strip-all -Wl,--export=tm_begin -Wl,--export=tm_press -Wl,--export=tm_clock -Wl,--export=tm_cut -Wl,--export=tm_get "$src" -o "$out"
fi
