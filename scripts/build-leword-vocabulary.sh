#!/bin/sh
set -eu
out=${1:-public/arcade/leword-vocabulary/core.wasm}
mkdir -p "$(dirname "$out")"
if [ "${LEWORD_NATIVE:-0}" = 1 ]; then
  c++ -std=c++17 -O2 -Wall -Wextra -Werror vendor/learning-rogue-leword-vocabulary/core.cpp scripts/fixtures/leword-vocabulary-native.cpp -o "$out"
else
  clang++-19 --target=wasm32 -std=c++17 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin -Wl,--no-entry -Wl,--export=leword_begin -Wl,--export=leword_tick -Wl,--export=leword_cut -Wl,--export=leword_get -Wl,--strip-all vendor/learning-rogue-leword-vocabulary/core.cpp -o "$out"
fi
