#!/usr/bin/env bash
set -euo pipefail
out=${1:-/dev/stdout}
"${HEART_CLANG:-clang++-19}" --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -emit-llvm -c -o - native-arcade/love-rush-heart-courier/core.cpp | "${HEART_LD:-wasm-ld-19}" --no-entry --export=heart_begin --export=heart_tick --export=heart_get --strip-all -o "$out" /dev/stdin
