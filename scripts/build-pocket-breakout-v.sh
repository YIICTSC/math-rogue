#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
out=${1:-/tmp/learning-rogue-breakout-v.wasm}
node scripts/prepare-pocket-breakout-v.mjs "$work/Breakout-v.safe.inc"
if [ "${BREAKOUT_NATIVE:-0}" = 1 ]; then
  "${CXX:-g++}" -std=c++17 -O2 -fwrapv -I"$work" vendor/breakout-v-web/adapter.cpp scripts/fixtures/pocket-breakout-v-native.cpp -o "$out"
else
  "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -fwrapv -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -fdata-sections -ffunction-sections -nostdlib \
    -I "$work" -Wl,--gc-sections -Wl,--no-entry -Wl,--strip-all \
    -Wl,--export=bv_boot -Wl,--export=bv_tick -Wl,--export=bv_read vendor/breakout-v-web/adapter.cpp -o "$out"
fi
