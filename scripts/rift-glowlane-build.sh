#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/sublinear-rift"
out="${1:-$root/public/arcade/rift-glowlane/core.wasm}"
if [ "${RIFT_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall "$src/glowlane.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=rv_begin -Wl,--export=rv_tick -Wl,--export=rv_cancel -Wl,--export=rv_get \
 -Wl,--export=rv_cell -Wl,--export=rv_lamp "$src/glowlane.cpp" -o "$out"
