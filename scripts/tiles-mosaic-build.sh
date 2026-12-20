#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/tiles-mosaic/core.wasm}
dir=vendor/frank-van-de-ven-tiles
mkdir -p "$(dirname "$out")"
if [ "${TILES_MOSAIC_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -O2 -std=c++17 "$dir/mosaic.cpp" "$dir/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin -Wl,--no-entry -Wl,--strip-all -Wl,--export=ti_begin -Wl,--export=ti_input -Wl,--export=ti_get -Wl,--export=ti_cell -Wl,--export=ti_piece "$dir/mosaic.cpp" -o "$out"
fi
