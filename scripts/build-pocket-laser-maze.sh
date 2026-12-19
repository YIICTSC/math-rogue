#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/laser-maze/core.wasm}
base=vendor/laser-maze-web
mkdir -p "$(dirname "$out")"
if [ "${LASER_NATIVE:-0}" = 1 ]; then
  "${CXX:-c++}" -std=c++17 -O2 -Wall "$base/laser_maze_web.cpp" "$base/native_harness.cpp" -o "$out"
else
  "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
   -Wl,--no-entry -Wl,--strip-all "$base/laser_maze_web.cpp" -o "$out"
fi
