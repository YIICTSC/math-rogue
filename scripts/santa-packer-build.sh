#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/santas-happy-little-packer/core.wasm}
dir=vendor/eried-happy-little-packer
mkdir -p "$(dirname "$out")"
if [ "${PACKER_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -O2 -std=c++17 "$dir/packer.cpp" "$dir/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin -Wl,--no-entry -Wl,--strip-all "$dir/packer.cpp" -o "$out"
fi
