#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/arcade/ardu-racer/core.wasm}
base=vendor/ardu-racer-web
mkdir -p "$(dirname "$out")"
if [ "${RACER_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -std=c++17 -O2 -ffp-contract=off -Wall ${RACER_ORACLE:+-DAR_ORACLE} "$base/vehicle_web.cpp" "$base/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin -ffp-contract=off \
 -Wl,--no-entry -Wl,--strip-all "$base/vehicle_web.cpp" -o "$out"
fi
