#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/dima78-clockwork-arc"
out="${1:-$root/public/arcade/clockwork-arc-lab/core.wasm}"
if [ "${ARC_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -ffp-contract=off -Wall -Wextra -Werror "$src/arc.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -ffp-contract=off -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=arc_begin -Wl,--export=arc_tick -Wl,--export=arc_cancel \
 -Wl,--export=arc_get -Wl,--export=arc_sample "$src/arc.cpp" -o "$out"
