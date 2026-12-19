#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
out=$1
CC=${CLANGXX:-clang++}
"$CC" --target=wasm32 -std=c++17 -O3 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti \
  -fdata-sections -ffunction-sections -nostdlib -Wl,--gc-sections -Wl,--no-entry -Wl,--strip-all \
  -Wl,--export=starcross_reset -Wl,--export=starcross_restore_unlock -Wl,--export=starcross_restore_cell \
  -Wl,--export=starcross_finish_resume -Wl,--export=starcross_cancel_input \
  -Wl,--export=starcross_tick -Wl,--export=starcross_read \
  vendor/ppot-picross/adapter.cpp -o "$out"
