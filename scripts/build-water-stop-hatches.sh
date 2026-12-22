#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
out=${1:?Supply output path}
if [ "${HATCH_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror vendor/learning-rogue-water-hatch/core.cpp vendor/learning-rogue-water-hatch/native.cpp -o "$out"
fi
exec "${CLANGXX:-clang++-19}" --target=wasm32 -std=c++17 -Oz -nostdlib -ffreestanding -fno-exceptions -fno-rtti \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=hatch_begin -Wl,--export=hatch_tick -Wl,--export=hatch_get vendor/learning-rogue-water-hatch/core.cpp -o "$out"
