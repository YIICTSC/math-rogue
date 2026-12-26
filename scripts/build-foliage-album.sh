#!/bin/sh
set -eu
out="${1:-public/arcade/foliage-observation-album/core.wasm}"
mkdir -p "$(dirname "$out")"
if [ "${FOLIAGE_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c99 -O2 -Wall -Wextra -Werror -DPHOTO_NATIVE vendor/jaychugstein-foliage-observation/album.c -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -O2 -ffreestanding -fno-builtin -fno-stack-protector -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=photo_begin -Wl,--export=photo_tick -Wl,--export=photo_get -Wl,--export=photo_fields -Wl,--export=photo_mask -Wl,--export=photo_foliage -Wl,--export=photo_measure vendor/jaychugstein-foliage-observation/album.c -o "$out"
fi
