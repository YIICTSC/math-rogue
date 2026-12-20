#!/bin/sh
set -eu
OUT="${1:-public/arcade/go-home-specimen-lab/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=go_reset -Wl,--export=go_tick \
 -Wl,--export=go_release -Wl,--export=go_read -Wl,--initial-memory=131072 -Wl,--max-memory=131072 \
 vendor/frank-van-de-ven-go-home/go-home.cpp -o "$OUT"
