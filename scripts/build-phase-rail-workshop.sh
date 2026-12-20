#!/bin/sh
set -eu
out="${1:-public/arcade/phase-rail-workshop/core.wasm}"
src=vendor/inajob-poitto-scope
if [ "${PHASE_NATIVE:-0}" = 1 ]; then
 "${CXX:-g++}" -std=c++17 -O2 "$src/phase.cpp" "$src/native.cpp" -o "$out"
else
 "${WASM_CXX:-clang++-18}" --target=wasm32 -std=c++17 -Oz -nostdlib -ffreestanding -fno-exceptions -fno-rtti -Wl,--no-entry -Wl,--strip-all -Wl,--export=pc_start -Wl,--export=pc_cancel -Wl,--export=pc_tick -Wl,--export=pc_get "$src/phase.cpp" -o "$out"
fi
