#!/bin/sh
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
out="$1"
tool="${POCKET_WASM_CXX:-clang++}"
"$tool" --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -fno-threadsafe-statics -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=mt_reset -Wl,--export=mt_clock -Wl,--export=mt_input \
 -Wl,--export=mt_read -Wl,--export=mt_cell -Wl,--export=mt_ink -Wl,--export=mt_path -Wl,--export=mt_clear -Wl,--export=mt_pace \
 "$root/vendor/drummyfish-microtd/garden-lab.cpp" -o "$out"
