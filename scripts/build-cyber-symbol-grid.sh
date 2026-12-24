#!/bin/sh
set -eu
here="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
out="${1:?output path}"
src="$here/vendor/learning-rogue-cyber-symbol-grid/core.cpp"
if [ "${CYBER_NATIVE:-0}" = 1 ]; then
  clang++-19 -std=c++17 -O2 -Wall -Wextra "$src" "$here/scripts/fixtures/cyber-symbol-native.cpp" -o "$out"
else
  clang++-19 --target=wasm32 -std=c++17 -Oz -nostdlib -fno-builtin -fno-exceptions -fno-rtti \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=sg_begin -Wl,--export=sg_press -Wl,--export=sg_clock -Wl,--export=sg_cut -Wl,--export=sg_get "$src" -o "$out"
fi
