#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/team-arg-fantasy-rampage"
out="${1:-$root/public/arcade/fantasy-rampage-four-lights/core.wasm}"
if [ "${FANTASY_RAMPAGE_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall "$src/four-lights.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=fr_begin -Wl,--export=fr_tick -Wl,--export=fr_command -Wl,--export=fr_get \
 -Wl,--export=fr_hand -Wl,--export=fr_card -Wl,--export=fr_preview -Wl,--export=fr_eval "$src/four-lights.cpp" -o "$out"
