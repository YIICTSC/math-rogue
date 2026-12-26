#!/bin/sh
set -eu
out="${1:-public/arcade/star-assembly-survey/core.wasm}"
src=vendor/learning-rogue-star-assembly/survey.c
if [ "${SURVEY_NATIVE:-0}" = 1 ]; then
 "${CC:-cc}" -std=c11 -O2 -Wall -Wextra -Werror "$src" vendor/learning-rogue-star-assembly/native.c -o "$out"
else
 "${CLANG:-clang-19}" --target=wasm32 -std=c11 -Oz -ffreestanding -fno-builtin -nostdlib "$src" -Wl,--no-entry -Wl,--export=survey_begin -Wl,--export=survey_tick -Wl,--export=survey_get -Wl,--strip-all -o "$out"
fi
