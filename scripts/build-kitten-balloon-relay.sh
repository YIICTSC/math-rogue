#!/bin/sh
set -eu
s=vendor/obono-kitten-balloon
if [ "${BALLOON_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/balloon.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=balloon_begin -Wl,--export=balloon_tick -Wl,--export=balloon_get "$s/balloon.cpp" -o "$1"
fi
