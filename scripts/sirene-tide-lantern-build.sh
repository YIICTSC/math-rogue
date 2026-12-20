#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/team-arg-sirene"
out="${1:-$root/public/arcade/sirene-tide-lantern/core.wasm}"
if [ "${SIRENE_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall "$src/tide.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=si_begin -Wl,--export=si_tick -Wl,--export=si_cancel -Wl,--export=si_get \
 -Wl,--export=si_gate -Wl,--export=si_hazard "$src/tide.cpp" -o "$out"
