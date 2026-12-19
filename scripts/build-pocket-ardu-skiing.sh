#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/ardu-skiing/core.wasm}
base=vendor/ardu-skiing-web
mkdir -p "$(dirname "$out")"
if [ "${SKI_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -std=c++17 -O2 -Wall "$base/slalom_web.cpp" "$base/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all "$base/slalom_web.cpp" -o "$out"
fi
