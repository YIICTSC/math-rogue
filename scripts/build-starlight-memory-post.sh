#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/madya-memory-post"
out="${1:-$root/public/arcade/starlight-memory-post/core.wasm}"
if [ "${MEMORY_POST_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/memory.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=sm_start -Wl,--export=sm_tick -Wl,--export=sm_get -Wl,--export=sm_route \
 "$src/memory.cpp" -o "$out"
