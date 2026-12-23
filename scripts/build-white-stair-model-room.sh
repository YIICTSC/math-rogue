#!/usr/bin/env bash
set -euo pipefail
src=native-arcade/white-stair-model-room/core.cpp
out=${1:-/dev/stdout}
"${WHITE_STAIR_CLANG:-clang++-19}" --target=wasm32 -x c++ -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -emit-llvm -c -o - - < "$src" | "${WHITE_STAIR_WASM_LD:-wasm-ld-19}" --no-entry --export=stair_begin --export=stair_tick --export=stair_get --strip-all -o "$out" /dev/stdin
