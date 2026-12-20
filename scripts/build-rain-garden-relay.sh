#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/ppot-rain-garden"
out="${1:-$root/public/arcade/rain-garden-relay/core.wasm}"
if [ "${RAIN_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/rain.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=rain_begin -Wl,--export=rain_tick -Wl,--export=rain_cancel \
 -Wl,--export=rain_get -Wl,--export=rain_drop "$src/rain.cpp" -o "$out"
