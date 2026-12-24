#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
out=$(realpath -m "${1:?Put output path after script name}")
cd "$root"
v=vendor/learning-rogue-display-shelf
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
python3 "$v/generate.py" "$v/shelves.json" > "$tmp/shelves.inc"
if [ "${SHELF_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror -I "$tmp" "$v/core.cpp" "$v/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++-19}" --target=wasm32 -std=c++17 -Oz -Wall -Wextra -Werror -nostdlib -ffreestanding -fno-exceptions -fno-rtti -I "$tmp" -x c++ -c -o "$tmp/core.o" "$v/core.cpp"
 "${WASM_LD:-wasm-ld-19}" --no-entry --strip-all --export=shelf_begin --export=shelf_tick --export=shelf_get -o "$out" "$tmp/core.o"
fi
