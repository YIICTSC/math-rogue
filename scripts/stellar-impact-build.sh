#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/stellar-impact/core.wasm}
dir=vendor/athene-allen-stellar-impact
mkdir -p "$(dirname "$out")"
if [ "${STELLAR_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -O2 -std=c++17 "$dir/flight.cpp" "$dir/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin -Wl,--no-entry -Wl,--strip-all "$dir/flight.cpp" -o "$out"
fi
