#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/noobgeek-dusk-span"
out="${1:-$root/public/arcade/dusk-span-relay/core.wasm}"
if [ "${DUSK_SPAN_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/span.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=span_begin -Wl,--export=span_tick -Wl,--export=span_cancel -Wl,--export=span_get "$src/span.cpp" -o "$out"
