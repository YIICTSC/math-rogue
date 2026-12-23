#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
cd "$root"
out=${1:?Supply output path}
core=vendor/learning-rogue-reflection-relay/core.cpp
if [ "${RELAY_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$core" vendor/learning-rogue-reflection-relay/native.cpp -o "$out"
fi
"${CLANGXX:-clang++-19}" --target=wasm32 -std=c++17 -Oz -Wall -Wextra -Werror \
 -nostdlib -ffreestanding -fno-exceptions -fno-rtti -x c++ -c -o - - < "$core" |
 "${WASM_LD:-wasm-ld-19}" --no-entry --strip-all --export=relay_begin --export=relay_tick --export=relay_get \
 -o "$out" /dev/stdin
