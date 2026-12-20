#!/bin/sh
set -eu
out="${1:?output WASM required}"
"${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-exceptions -fno-rtti -fno-threadsafe-statics -nostdlib \
  -Wl,--no-entry -Wl,--strip-all -Wl,--export=hs_reset -Wl,--export=hs_cmd -Wl,--export=hs_read -Wl,--export=hs_cross -Wl,--export=hs_network \
  vendor/sebastian-nowozin-hashi/waterway.cpp -o "$out"
