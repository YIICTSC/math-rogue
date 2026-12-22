#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
out=${1:?Supply output path}
if [ "${COMPASS_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror vendor/lorandil-compass-turn/turn.cpp vendor/lorandil-compass-turn/native.cpp -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -Oz -nostdlib -ffreestanding -fno-exceptions -fno-rtti \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=turn_begin -Wl,--export=turn_tick -Wl,--export=turn_get vendor/lorandil-compass-turn/turn.cpp -o "$out"
