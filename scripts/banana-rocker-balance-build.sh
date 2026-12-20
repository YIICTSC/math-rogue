#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/tommy-banana-rocker"
out="${1:-$root/public/arcade/banana-rocker-balance/core.wasm}"
if [ "${BANANA_ROCKER_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall "$src/balance.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=br_begin -Wl,--export=br_tick -Wl,--export=br_get \
 "$src/balance.cpp" -o "$out"
