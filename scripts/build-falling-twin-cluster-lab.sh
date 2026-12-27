#!/bin/sh
set -eu
src=vendor/learning-rogue-falling-twin-cluster-lab/twin.c
out=${1:-public/arcade/falling-twin-cluster-lab/core.wasm}
if [ "${TWIN_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c17 -O2 -Wall -Wextra -Werror -DNATIVE_TRACE "$src" -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -std=c17 -Oz -ffreestanding -fno-builtin -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=twin_begin -Wl,--export=twin_tick -Wl,--export=twin_get "$src" -o "$out"
fi
