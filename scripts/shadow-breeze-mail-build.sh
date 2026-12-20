#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/team-arg-shadow-runner"
out="${1:-$root/public/arcade/shadow-breeze-mail/core.wasm}"
if [ "${SHADOW_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall "$src/breeze.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=sr_begin -Wl,--export=sr_tick -Wl,--export=sr_cancel -Wl,--export=sr_get \
 -Wl,--export=sr_mark "$src/breeze.cpp" -o "$out"
