#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/james-howard-catacombs"
out="${1:-$root/public/arcade/catacomb-archive/core.wasm}"
if [ "${CATACOMB_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall "$src/archive.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=ca_begin -Wl,--export=ca_tick -Wl,--export=ca_cancel -Wl,--export=ca_get \
 -Wl,--export=ca_cell -Wl,--export=ca_find "$src/archive.cpp" -o "$out"
