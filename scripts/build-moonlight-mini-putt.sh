#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/ballentine-mini-putt"
out="${1:-$root/public/arcade/moonlight-mini-putt/core.wasm}"
if [ "${MINIPUTT_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/green.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=mp_start -Wl,--export=mp_tick -Wl,--export=mp_cancel -Wl,--export=mp_get -Wl,--export=mp_rect \
 "$src/green.cpp" -o "$out"
