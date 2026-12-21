#!/bin/sh
set -eu
out="${1:-public/arcade/fold-atlas-circuit/core.wasm}"
case "${FOLD_ATLAS_NATIVE:-0}" in
  1) c++ -std=c++17 -O2 vendor/tuxinator-fold-atlas/atlas.cpp vendor/tuxinator-fold-atlas/native.cpp -o "$out";;
  *) clang++ -std=c++17 -Oz --target=wasm32 -ffreestanding -fno-exceptions -fno-rtti -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=fold_begin -Wl,--export=fold_tick -Wl,--export=fold_get vendor/tuxinator-fold-atlas/atlas.cpp -o "$out";;
esac
