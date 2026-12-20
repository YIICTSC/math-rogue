#!/bin/sh
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
out=${1:-"$root/public/arcade/buck-clockwork/core.wasm"}
tool=${POCKET_WASM_CXX:-clang++}
"$tool" --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -fno-threadsafe-statics -nostdlib \
  -Wl,--no-entry -Wl,--strip-all \
  -Wl,--export=buck_reset -Wl,--export=buck_clock -Wl,--export=buck_input -Wl,--export=buck_read \
  -Wl,--export=buck_shown -Wl,--export=buck_clear_input -Wl,--export=buck_reveal_again \
  -Wl,--export=buck_set_rate -Wl,--export=buck_rule_window \
  "$root/vendor/jaychugstein-buck-off/buck-clockwork.cpp" -o "$out"
