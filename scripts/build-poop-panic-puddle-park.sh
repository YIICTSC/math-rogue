#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/inajob-poop-panic"
out="${1:-$root/public/arcade/poop-panic-puddle-park/core.wasm}"
if [ "${PUDDLE_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -pedantic "$src/puddle-park.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=cp_begin -Wl,--export=cp_tick -Wl,--export=cp_get \
 -Wl,--export=cp_item -Wl,--export=cp_near "$src/puddle-park.cpp" -o "$out"
