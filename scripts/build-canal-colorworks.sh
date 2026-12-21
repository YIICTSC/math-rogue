#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/franz-canal-colorworks"
out="${1:-$root/public/arcade/canal-colorworks/core.wasm}"
if [ "${CANAL_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/canal.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=canal_begin -Wl,--export=canal_tick -Wl,--export=canal_get -Wl,--export=canal_tile "$src/canal.cpp" -o "$out"
