#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/freezing-snail-satellite-relay"
out="${1:-$root/public/arcade/satellite-relay/core.wasm}"
if [ "${RELAY_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/relay.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=rl_begin -Wl,--export=rl_tick -Wl,--export=rl_cancel -Wl,--export=rl_get \
 -Wl,--export=rl_object "$src/relay.cpp" -o "$out"
