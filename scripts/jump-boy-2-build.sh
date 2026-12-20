#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/jump-boy-2/core.wasm}
dir=vendor/t-iwasaki-jump-boy-2
mkdir -p "$(dirname "$out")"
if [ "${JUMP_BOY_2_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -O2 -std=c++17 "$dir/tower.cpp" "$dir/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin -Wl,--no-entry -Wl,--strip-all -Wl,--export=jb_begin -Wl,--export=jb_tick -Wl,--export=jb_get -Wl,--export=jb_enabled -Wl,--export=jb_bolt "$dir/tower.cpp" -o "$out"
fi
