#!/bin/sh
set -eu
out="${1:-public/arcade/ebbtide-lock-survey/core.wasm}"
case "${EBBTIDE_NATIVE:-0}" in
  1) c++ -std=c++17 -O2 vendor/garage-ebbtide-survey/survey.cpp vendor/garage-ebbtide-survey/native.cpp -o "$out";;
  *) clang++ -std=c++17 -Oz --target=wasm32 -ffreestanding -fno-exceptions -fno-rtti -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=ebbtide_begin -Wl,--export=ebbtide_tick -Wl,--export=ebbtide_get vendor/garage-ebbtide-survey/survey.cpp -o "$out";;
esac
