#!/bin/sh
set -eu
base=vendor/learning-rogue-newblocks-atelier-rows
out="$1"
if [ "${BLOCKS_NATIVE:-0}" = 1 ]; then
 clang++-19 -std=c++17 -O2 "$base/core.cpp" "$base/native.cpp" -o "$out"
else
 clang++-19 --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-exceptions -fno-rtti -fno-ident -nostdlib \
 -Wl,--no-entry,--strip-all,--export=block_begin,--export=block_key,--export=block_tick,--export=block_get,--export=block_restore_begin,--export=block_restore_cell,--export=block_restore_end "$base/core.cpp" -o "$out"
fi
