#!/bin/sh
set -eu
OUT="${1:-public/arcade/escaper-droid-mirror-archive/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++-18}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=ed_reset -Wl,--export=ed_tick -Wl,--export=ed_release -Wl,--export=ed_read \
 -Wl,--initial-memory=131072 -Wl,--max-memory=131072 vendor/team-arg-escaper-droid/mirror-archive.cpp -o "$OUT"
