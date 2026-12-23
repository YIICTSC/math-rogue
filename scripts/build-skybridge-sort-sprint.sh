#!/usr/bin/env bash
set -euo pipefail
in=native-arcade/skybridge-sort-sprint/core.cpp
out=${1:-/dev/stdout}
"${SKYBRIDGE_CLANG:-clang++-19}" --target=wasm32 -x c++ -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -emit-llvm -c -o - - < "$in" | "${SKYBRIDGE_WASM_LD:-wasm-ld-19}" --no-entry --export=sprint_begin --export=sprint_tick --export=sprint_get --strip-all -o "$out" /dev/stdin
