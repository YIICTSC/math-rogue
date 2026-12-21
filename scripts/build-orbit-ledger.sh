#!/bin/sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
src="$root/vendor/ppot-orbit-ledger"
out="${1:-$root/public/arcade/orbit-ledger/core.wasm}"
if [ "${LEDGER_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$src/ledger.cpp" "$src/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -nostdlib -ffreestanding -fno-builtin \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=ledger_begin -Wl,--export=ledger_tick -Wl,--export=ledger_get -Wl,--export=ledger_card "$src/ledger.cpp" -o "$out"
