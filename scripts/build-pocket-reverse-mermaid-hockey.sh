#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/reverse-mermaid-hockey/core.wasm}
base=vendor/reverse-mermaid-hockey-web
mkdir -p "$(dirname "$out")"
if [ "${RMH_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -std=c++17 -O2 -Wall "$base/rink_web.cpp" "$base/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin -Wl,--no-entry -Wl,--strip-all "$base/rink_web.cpp" -o "$out"
fi
