#!/bin/sh
set -eu
src=vendor/serisman-word-window
out=$1
if [ "${WORD_NATIVE:-0}" = 1 ]; then
  clang++ -std=c++17 -O2 "$src/word.cpp" "$src/native.cpp" -o "$out"
else
  clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -nostdlib \
    -Wl,--no-entry -Wl,--strip-all -Wl,--export=word_begin -Wl,--export=word_tick \
    -Wl,--export=word_get "$src/word.cpp" -o "$out"
fi
