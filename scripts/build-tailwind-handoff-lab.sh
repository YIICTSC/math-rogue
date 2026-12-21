#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/targ-tailwind-initiative"
out="${1:-$root/public/arcade/tailwind-handoff-lab/core.wasm}"
if [ "${TAILWIND_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/tailwind.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=tailwind_begin -Wl,--export=tailwind_tick -Wl,--export=tailwind_get "$src/tailwind.cpp" -o "$out"
