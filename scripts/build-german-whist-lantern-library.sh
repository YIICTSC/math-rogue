#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/ppot-german-whist"
out="${1:-$root/public/arcade/german-whist-lantern-library/core.wasm}"
if [ "${WHIST_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -pedantic "$src/library-whist.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=gw_begin -Wl,--export=gw_move -Wl,--export=gw_commit -Wl,--export=gw_next \
 -Wl,--export=gw_get -Wl,--export=gw_card -Wl,--export=gw_valid -Wl,--export=gw_duel "$src/library-whist.cpp" -o "$out"
