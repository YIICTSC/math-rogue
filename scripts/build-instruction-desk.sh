#!/bin/sh
set -eu
out="${1:-public/arcade/instruction-sorting-desk/core.wasm}"
mkdir -p "$(dirname "$out")"
if [ "${DESK_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c99 -O2 -Wall -Wextra -Werror -DDESK_NATIVE vendor/learning-rogue-instruction-desk/desk.c -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -O2 -ffreestanding -fno-builtin -fno-stack-protector -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=desk_begin -Wl,--export=desk_tick -Wl,--export=desk_get -Wl,--export=desk_fields -Wl,--export=desk_module vendor/learning-rogue-instruction-desk/desk.c -o "$out"
fi
