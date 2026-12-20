#!/bin/sh
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
out="${1:-"$root/public/arcade/downdraft-shaft/core.wasm"}"
tool="${POCKET_WASM_CXX:-clang++}"
"$tool" --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -fno-threadsafe-statics -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=dd_reset -Wl,--export=dd_clock -Wl,--export=dd_input \
 -Wl,--export=dd_read -Wl,--export=dd_pad -Wl,--export=dd_clear -Wl,--export=dd_set_pace -Wl,--export=dd_rule \
 "$root/vendor/tonym128-downdraft/downdraft-shaft.cpp" -o "$out"
