#!/bin/sh
set -eu
s=vendor/pmwasson-forkline
if [ "${FORK_NATIVE:-0}" = 1 ]; then
 clang++ -std=c++17 -O2 "$s/fork.cpp" "$s/native.cpp" -o "$1"
else
 clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -nostdlib \
  -Wl,--no-entry -Wl,--strip-all -Wl,--export=fork_begin -Wl,--export=fork_tick -Wl,--export=fork_get "$s/fork.cpp" -o "$1"
fi
