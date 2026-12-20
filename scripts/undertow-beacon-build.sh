#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/undertow-beacon/core.wasm}
dir=vendor/bitb4nger-undertow
mkdir -p "$(dirname "$out")"
if [ "${UNDERTOW_BEACON_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -O2 -std=c++17 "$dir/beacon.cpp" "$dir/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin -Wl,--no-entry -Wl,--strip-all -Wl,--export=ut_begin -Wl,--export=ut_input -Wl,--export=ut_tick -Wl,--export=ut_get -Wl,--export=ut_terrain -Wl,--export=ut_cost -Wl,--export=ut_unit "$dir/beacon.cpp" -o "$out"
fi
