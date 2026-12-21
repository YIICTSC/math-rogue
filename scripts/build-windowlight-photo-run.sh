#!/bin/sh
set -eu
s=vendor/modus-windowlight-photo
if [ "${PHOTO_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/core.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
  -Wl,--no-entry -Wl,--strip-all -Wl,--export=photo_begin -Wl,--export=photo_tick -Wl,--export=photo_get "$s/core.cpp" -o "$1"
fi
