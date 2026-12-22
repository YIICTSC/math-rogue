#!/bin/sh
set -eu
s=vendor/combee-icicle-tray
if [ "${ICE_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 -Werror "$s/ice.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=ice_begin -Wl,--export=ice_tick -Wl,--export=ice_get "$s/ice.cpp" -o "$1"
fi
