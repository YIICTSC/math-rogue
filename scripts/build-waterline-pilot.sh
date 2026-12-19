#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
out=${1:-/tmp/learning-rogue-waterline.wasm}
CC=${CLANGXX:-clang++}
command -v "$CC" >/dev/null
"$CC" --target=wasm32 -std=c++17 -O3 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti \
  -fdata-sections -ffunction-sections -nostdlib -Wl,--gc-sections -Wl,--no-entry -Wl,--strip-all \
  -Wl,--export=waternet_reset -Wl,--export=waternet_restore -Wl,--export=waternet_cancel_input \
  -Wl,--export=waternet_tick -Wl,--export=waternet_read \
  vendor/willems-waternet/rules.cpp vendor/willems-waternet/adapter.cpp -o "$out"
node scripts/test-waterline-wasm-pilot.mjs "$out"
