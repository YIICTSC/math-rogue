#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
out=${1:-/tmp/learning-rogue-hopper.wasm}
CC=${CLANGXX:-clang++}
command -v "$CC" >/dev/null
"$CC" --target=wasm32 -std=c++17 -O3 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -fdata-sections -ffunction-sections \
  -Wno-c++11-narrowing -Wno-constant-conversion -nostdlib \
  -I vendor/obono-hopper-web -Wl,--gc-sections -Wl,--no-entry -Wl,--strip-all \
  -Wl,--allow-undefined -Wl,--export=hopper_reset -Wl,--export=hopper_tick -Wl,--export=hopper_read \
  vendor/obono-hopper-web/adapter.cpp -o "$out"
node scripts/test-hopper-wasm-pilot.mjs "$out"
