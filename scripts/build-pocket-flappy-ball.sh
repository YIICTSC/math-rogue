#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/flappy-ball/core.wasm}
adapter=vendor/flappy-ball-web/adapter.cpp
if [ "${FLAPPY_NATIVE:-0}" = 1 ]; then
  "${CXX:-c++}" -std=c++20 -fsigned-char -O2 "$adapter" vendor/flappy-ball-web/parity.cpp -o "$out"
else
  "${CLANGXX:-clang++}" --target=wasm32 -std=c++20 -fsigned-char -Oz -fno-exceptions -fno-rtti -fno-builtin -nostdlib     -Wl,--no-entry -Wl,--strip-all -Wl,--export=fb_boot -Wl,--export=fb_tick -Wl,--export=fb_read "$adapter" -o "$out"
fi
