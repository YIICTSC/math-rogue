#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/ppot-cloud-notebook"
out="${1:-$root/public/arcade/cloud-notebook/core.wasm}"
if [ "${CLOUD_NOTE_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/cloud.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=cloud_begin -Wl,--export=cloud_tick -Wl,--export=cloud_get -Wl,--export=cloud_cell "$src/cloud.cpp" -o "$out"
