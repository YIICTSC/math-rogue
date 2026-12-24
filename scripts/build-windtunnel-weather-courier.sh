#!/usr/bin/env bash
set -euo pipefail
in=native-arcade/windtunnel-weather-courier/core.cpp
out=${1:-/dev/stdout}
"${TUNNEL_CLANG:-clang++-19}" --target=wasm32 -x c++ -std=c++17 -O2 -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -emit-llvm -c -o - - < "$in" | "${TUNNEL_WASM_LD:-wasm-ld-19}" --no-entry --export=tunnel_begin --export=tunnel_tick --export=tunnel_get --export=tunnel_wall --strip-all -o "$out" /dev/stdin
