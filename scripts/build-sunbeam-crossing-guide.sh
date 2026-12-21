#!/bin/sh
set -eu
s=vendor/sanatan-sunbeam-guide
if [ "${GUIDE_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/guide.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=guide_begin -Wl,--export=guide_tick -Wl,--export=guide_get "$s/guide.cpp" -o "$1"
fi
