#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/mamacos-ribbon-duet"
out="${1:-$root/public/arcade/ribbon-duet/core.wasm}"
if [ "${DUET_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/duet.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=duet_begin -Wl,--export=duet_tick -Wl,--export=duet_get "$src/duet.cpp" -o "$out"
