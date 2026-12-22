#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
out=${1:?Supply output path}
if [ "${STAMP_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror vendor/learning-rogue-beatstamp/core.cpp vendor/learning-rogue-beatstamp/native.cpp -o "$out"
fi
exec "${CLANGXX:-clang++-19}" --target=wasm32 -std=c++17 -Oz -nostdlib -ffreestanding -fno-exceptions -fno-rtti \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=stamp_begin -Wl,--export=stamp_tick -Wl,--export=stamp_get vendor/learning-rogue-beatstamp/core.cpp -o "$out"
