#!/bin/sh
set -eu
s=vendor/teamarg-star-lantern-escort
if [ "${ESCORT_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 -Werror "$s/escort.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=escort_begin -Wl,--export=escort_tick -Wl,--export=escort_get "$s/escort.cpp" -o "$1"
fi
