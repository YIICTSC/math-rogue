#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/incher/core.wasm}
dir=vendor/dial-incher
mkdir -p "$(dirname "$out")"
if [ "${INCHER_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -O2 -std=c++17 "$dir/greenhouse.cpp" "$dir/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin -Wl,--no-entry -Wl,--strip-all -Wl,--export=in_begin -Wl,--export=in_step -Wl,--export=in_tick -Wl,--export=in_get -Wl,--export=in_tile "$dir/greenhouse.cpp" -o "$out"
fi
