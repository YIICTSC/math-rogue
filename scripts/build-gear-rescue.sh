#!/usr/bin/env bash
set -euo pipefail
root=$(cd -P -- "$(dirname -- "$0")/.." && pwd)
code="$root/vendor/learning-rogue-gear-rescue"
output=${1:-"$root/public/arcade/gear-rescue/core.wasm"}
if [[ ${GEAR_NATIVE:-0} = 1 ]]; then
 "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Wno-misleading-indentation "$code/core.cpp" "$code/native.cpp" -o "$output"
else
 "${GEAR_CLANG:-clang++-19}" --target=wasm32 -std=c++17 -O2 -x c++ -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -flto=thin -c "$code/core.cpp" -o - | \
 "${GEAR_LLD:-wasm-ld-19}" --no-entry --export=gear_begin --export=gear_tick --export=gear_get --strip-all --gc-sections -o "$output" /dev/stdin
fi
