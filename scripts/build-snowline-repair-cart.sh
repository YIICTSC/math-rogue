#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/hartmann-microtank-scope"
out="${1:-$root/public/arcade/snowline-repair-cart/core.wasm}"
if [ "${SNOWLINE_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/snowline.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=rc_start -Wl,--export=rc_tick -Wl,--export=rc_cancel -Wl,--export=rc_get -Wl,--export=rc_cell \
 "$src/snowline.cpp" -o "$out"
