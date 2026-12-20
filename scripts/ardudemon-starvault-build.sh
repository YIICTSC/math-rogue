#!/bin/sh
set -eu
here="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
vendor="$here/vendor/sublinear-ardudemon"
out="${1:-$here/public/arcade/ardudemon-starvault/core.wasm}"
if [ "${ARDUDEMON_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra "$vendor/starvault.cpp" "$vendor/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=ac_begin -Wl,--export=ac_tick -Wl,--export=ac_get -Wl,--export=ac_tile -Wl,--export=ac_enemy -Wl,--export=ac_room \
 "$vendor/starvault.cpp" -o "$out"
