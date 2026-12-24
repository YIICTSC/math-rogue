#!/usr/bin/env bash
set -euo pipefail
in=native-arcade/waterlab-pulse-line/core.cpp
out=${1:-/dev/stdout}
"${PULSE_CLANG:-clang++-19}" --target=wasm32 -x c++ -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -emit-llvm -c -o - - < "$in" | "${PULSE_WASM_LD:-wasm-ld-19}" --no-entry --export=pulse_begin --export=pulse_tick --export=pulse_get --strip-all -o "$out" /dev/stdin
