#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/frank-van-de-ven-sunbeam-sums"
out="${1:-$root/public/arcade/sunbeam-sums/core.wasm}"
if [ "${SUN_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/sun.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=sun_begin -Wl,--export=sun_tick \
 -Wl,--export=sun_get -Wl,--export=sun_answer_slot "$src/sun.cpp" -o "$out"
