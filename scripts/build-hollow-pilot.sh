#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
out=${1:-/tmp/learning-rogue-hollow.wasm}
CC=${CLANGXX:-clang++}
command -v "$CC" >/dev/null
"$CC" --target=wasm32 -std=c++17 -O3 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti \
  -fsigned-char -fwrapv -fdata-sections -ffunction-sections -nostdlib \
  -Wl,--gc-sections -Wl,--no-entry -Wl,--strip-all -Wl,--allow-undefined \
  -Wl,--export=hollow_reset -Wl,--export=hollow_tick -Wl,--export=hollow_read \
  vendor/obono-hollow/adapter.cpp -o "$out"
node scripts/test-hollow-wasm-pilot.mjs "$out"
