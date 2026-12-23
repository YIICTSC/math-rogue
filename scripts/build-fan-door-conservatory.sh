#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
target="${1:-$here/public/arcade/fan-door-conservatory/core.wasm}"
"${CLANGXX:-clang++-19}" --target=wasm32 -x c++ -std=c++17 -Oz -fno-rtti -fno-exceptions -ffreestanding -fno-builtin -c "$here/vendor/learning-rogue-fan-door/core.cpp" -o - |
 "${WASM_LD:-wasm-ld-19}" --no-entry --strip-all --export=fd_begin --export=fd_step --export=fd_cell --export=fd_marker --export=fd_gate --export=fd_get --export=fd_score -o "$target" /dev/stdin
