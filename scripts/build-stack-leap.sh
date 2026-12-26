#!/bin/sh
set -eu
out="${1:-public/arcade/stack-leap-relay/core.wasm}"
mkdir -p "$(dirname "$out")"
if [ "${STACK_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c99 -O2 -Wall -Wextra -Werror -DSTACK_NATIVE vendor/learning-rogue-stack-leap/stack.c -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -O2 -ffreestanding -fno-builtin -fno-stack-protector -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=stack_begin -Wl,--export=stack_tick -Wl,--export=stack_get -Wl,--export=stack_fields vendor/learning-rogue-stack-leap/stack.c -o "$out"
fi
