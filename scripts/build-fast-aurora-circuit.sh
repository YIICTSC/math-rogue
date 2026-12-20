#!/bin/sh
set -eu
OUT="${1:-public/arcade/fast-aurora-circuit/core.wasm}"
mkdir -p "$(dirname "$OUT")"
exec "${CLANGXX:-clang++-18}" --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=fc_reset -Wl,--export=fc_tick -Wl,--export=fc_release -Wl,--export=fc_read -Wl,--export=fc_rule \
 -Wl,--initial-memory=131072 -Wl,--max-memory=131072 vendor/byron-holldorf-fast/aurora-circuit.cpp -o "$OUT"
