#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/obono-prism-seal-bench"
out="${1:-$root/public/arcade/prism-seal-bench/core.wasm}"
if [ "${PRISM_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/prism.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=prism_begin -Wl,--export=prism_tick -Wl,--export=prism_get "$src/prism.cpp" -o "$out"
