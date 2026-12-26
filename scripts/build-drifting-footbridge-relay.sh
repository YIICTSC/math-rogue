#!/bin/sh
set -eu
src=vendor/learning-rogue-drifting-footbridge-relay/bridge.c
out=${1:-public/arcade/drifting-footbridge-relay/core.wasm}
if [ "${BRIDGE_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c17 -O2 -Wall -Wextra -Werror -DNATIVE_TRACE "$src" -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -std=c17 -Oz -ffreestanding -fno-builtin -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=bridge_begin -Wl,--export=bridge_tick -Wl,--export=bridge_get "$src" -o "$out"
fi
