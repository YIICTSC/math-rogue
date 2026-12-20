#!/bin/sh
set -eu
out="${1:?output WASM required}"
test -n "$out"
"${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-exceptions -fno-rtti -fno-threadsafe-statics -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=lr_reset -Wl,--export=lr_cmd -Wl,--export=lr_step -Wl,--export=lr_read -Wl,--export=lr_target \
 vendor/olikraus-little-rook/studio.cpp -o "$out"
