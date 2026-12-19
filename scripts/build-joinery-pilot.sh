#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
out=$1
CC=${CLANGXX:-clang++}
"$CC" --target=wasm32 -std=c++17 -O3 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti \
  -fdata-sections -ffunction-sections -nostdlib -Wl,--gc-sections -Wl,--no-entry -Wl,--strip-all \
  -Wl,--export=joinery_reset -Wl,--export=joinery_restore -Wl,--export=joinery_cancel_input \
  -Wl,--export=joinery_tick -Wl,--export=joinery_read \
  vendor/obono-chiemagari/adapter.cpp -o "$out"
