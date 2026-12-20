#!/bin/sh
set -eu
out="${1:?output WASM required}"
test -n "$out"
"${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-exceptions -fno-rtti -fno-threadsafe-statics -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=bg_reset -Wl,--export=bg_command -Wl,--export=bg_step -Wl,--export=bg_read \
 vendor/ignacio-vina-bangi/star-seeds.cpp -o "$out"
