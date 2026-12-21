#!/bin/sh
set -eu
out="${1:-public/arcade/prism-imprint-hall/core.wasm}"
case "${PRISM_HALL_NATIVE:-0}" in
  1) c++ -std=c++17 -O2 vendor/obono-prism-imprint/prism.cpp vendor/obono-prism-imprint/native.cpp -o "$out";;
  *) clang++ -std=c++17 -Oz --target=wasm32 -ffreestanding -fno-exceptions -fno-rtti -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=prism_begin -Wl,--export=prism_tick -Wl,--export=prism_get vendor/obono-prism-imprint/prism.cpp -o "$out";;
esac
