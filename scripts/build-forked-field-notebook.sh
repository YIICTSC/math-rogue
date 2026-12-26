#!/bin/sh
set -eu
out="${1:-public/arcade/forked-field-notebook/core.wasm}"
src=vendor/learning-rogue-forked-field-notebook
if [ "${NOTEBOOK_NATIVE:-0}" = 1 ]; then
  ${CC:-cc} -O2 -std=c11 -Wall -Wextra -Werror "$src/field.c" "$src/native.c" -o "$out"
else
  ${CLANG:-clang-19} --target=wasm32 -Oz -nostdlib -fno-builtin -fvisibility=hidden -Wall -Wextra -Werror -Wl,--no-entry -Wl,--export=notebook_begin -Wl,--export=notebook_act -Wl,--export=notebook_tick -Wl,--export=notebook_get -Wl,--strip-all "$src/field.c" -o "$out"
fi
