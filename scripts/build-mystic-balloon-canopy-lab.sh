#!/bin/sh
set -eu
out="${1:?output WASM required}"
"${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-exceptions -fno-rtti -fno-threadsafe-statics -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=mb_ref -Wl,--export=mb_reset -Wl,--export=mb_tick -Wl,--export=mb_read -Wl,--export=mb_release \
 vendor/team-arg-mystic-balloon/canopy.cpp -o "$out"
