#!/bin/sh
set -eu
s=vendor/north-sunpatch-nook
if [ "${NOOK_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/nook.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=nook_begin -Wl,--export=nook_tick -Wl,--export=nook_get "$s/nook.cpp" -o "$1"
fi
