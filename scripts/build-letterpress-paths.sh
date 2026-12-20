#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/ppot-turtle-bridge"
out="${1:-$root/public/arcade/letterpress-paths/core.wasm}"
if [ "${LETTERPRESS_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/letterpress.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=lp_begin -Wl,--export=lp_tick -Wl,--export=lp_cancel -Wl,--export=lp_get \
 -Wl,--export=lp_deck "$src/letterpress.cpp" -o "$out"
