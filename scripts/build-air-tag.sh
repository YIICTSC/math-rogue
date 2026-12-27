#!/bin/sh
set -eu
out="${1:-public/arcade/air-tag-relay/core.wasm}"
mkdir -p "$(dirname "$out")"
if [ "${AIR_TAG_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c99 -O2 -Wall -Wextra -Werror -DAIR_TAG_NATIVE vendor/learning-rogue-air-tag/tag.c -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -O2 -ffreestanding -fno-builtin -fno-stack-protector -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=tag_begin -Wl,--export=tag_tick -Wl,--export=tag_get -Wl,--export=tag_fields vendor/learning-rogue-air-tag/tag.c -o "$out"
fi
