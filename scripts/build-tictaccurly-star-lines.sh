#!/bin/sh
set -eu
out="$1"
[ -n "$out" ]
src="vendor/learning-rogue-tictaccurly-star-lines/core.cpp"
if [ "${CURLY_NATIVE:-0}" = 1 ]; then
  clang++-19 -O2 -std=c++17 "$src" vendor/learning-rogue-tictaccurly-star-lines/native.cpp -o "$out"
else
  clang++-19 --target=wasm32 -fuse-ld=lld-19 -O2 -std=c++17 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
    -Wl,--no-entry -Wl,--export=curly_begin -Wl,--export=curly_key -Wl,--export=curly_tick -Wl,--export=curly_get -Wl,--strip-all "$src" -o "$out"
fi
