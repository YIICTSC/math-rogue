#!/usr/bin/env bash
set -euo pipefail
in=native-arcade/greenhouse-switch-carts/core.cpp
out=${1:-/dev/stdout}
"${SWITCH_CARTS_CLANG:-clang++-19}" --target=wasm32 -x c++ -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -emit-llvm -c -o - - < "$in" | "${SWITCH_CARTS_WASM_LD:-wasm-ld-19}" --no-entry --export=cart_begin --export=cart_tick --export=cart_get --strip-all -o "$out" /dev/stdin
