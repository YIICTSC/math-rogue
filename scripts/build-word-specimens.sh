#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)
out=$(realpath -m "${1:?Supply the output path}")
cd "$root"
vendor=vendor/learning-rogue-word-specimens
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT INT TERM
python3 "$vendor/generate.py" "$vendor/decks.json" > "$tmp/word-decks.inc"
if [ "${WORDS_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror -I "$tmp" "$vendor/core.cpp" "$vendor/native.cpp" -o "$out"
else
 "${CLANGXX:-clang++-19}" --target=wasm32 -std=c++17 -Oz -Wall -Wextra -Werror -nostdlib -ffreestanding -fno-exceptions -fno-rtti -I "$tmp" -x c++ -c -o "$tmp/core.o" "$vendor/core.cpp"
 "${WASM_LD:-wasm-ld-19}" --no-entry --strip-all --export=words_begin --export=words_tick --export=words_get -o "$out" "$tmp/core.o"
fi
