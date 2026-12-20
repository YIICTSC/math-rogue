#!/bin/sh
set -eu
out="${1:-/tmp/windward.wasm}"
if [ "${WIND_NATIVE:-0}" = 1 ]; then
  c++ -std=c++17 -O2 -Wall -Wextra -Werror vendor/jaychugstein-glider-flight/native.cpp -o "$out"
else
  "${CLANGXX:-clang++-18}" --target=wasm32 -Oz -ffreestanding -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=gl_start -Wl,--export=gl_release \
    -Wl,--export=gl_tick -Wl,--export=gl_get vendor/jaychugstein-glider-flight/glider.cpp -o "$out"
fi
