#!/usr/bin/env bash
set -euo pipefail
compiler="${CLANGXX:-clang++-19}"
linker="${WASM_LD:-wasm-ld-19}"
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
source="$root/vendor/learning-rogue-climate-tray-lab/core.cpp"
target="${1:-$root/public/arcade/climate-tray-lab/climate-tray-lab.wasm}"
"$compiler" --target=wasm32 -x c++ -std=c++17 -Oz -fno-exceptions -fno-rtti -ffreestanding -c "$source" -o - |
 "$linker" --no-entry --strip-all --export=climate_begin --export=climate_step --export=climate_score -o "$target" /dev/stdin
