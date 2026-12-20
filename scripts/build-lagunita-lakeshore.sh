#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
out=${1:-"$root/public/arcade/lagunita-lakeshore/core.wasm"}
clang++ --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -nostdlib \
  -Wl,--no-entry -Wl,--strip-all -Wl,--initial-memory=131072 \
  -Wl,--export=lag_reset -Wl,--export=lag_clear_input -Wl,--export=lag_tick -Wl,--export=lag_read \
  -Wl,--export=lag_plot -Wl,--export=lag_built -Wl,--export=lag_scope_oracle \
  "$root/vendor/renato-grottesi-lagunita/lagunita-lakeshore.cpp" -o "$out"
