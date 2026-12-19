#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
out=$1
CC=${CLANGXX:-clang++}
"$CC" --target=wasm32 -std=c++17 -O3 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti \
  -fdata-sections -ffunction-sections -nostdlib -Wl,--gc-sections -Wl,--no-entry -Wl,--strip-all \
  -Wl,--export=toyokumono_reset -Wl,--export=toyokumono_restore_best \
  -Wl,--export=toyokumono_tick -Wl,--export=toyokumono_read \
  vendor/obono-toyokumono/adapter.cpp -o "$out"
