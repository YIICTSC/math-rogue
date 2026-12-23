#!/usr/bin/env sh
set -eu
out="${1:-public/arcade/komorebi-clinic/core.wasm}"
src=vendor/learning-rogue-komorebi-clinic/clinic.cpp
if [ "${CLINIC_NATIVE:-0}" = 1 ]; then
 "${CXX:-clang++-19}" -std=c++17 -O2 "$src" vendor/learning-rogue-komorebi-clinic/trace.cpp -o "$out"
else
 "${CLINIC_CLANG:-clang++-19}" --target=wasm32 -std=c++17 -Oz -nostdlib -fno-builtin -fno-exceptions -fno-rtti -Wl,--no-entry,--strip-all,--export=clinic_begin,--export=clinic_step,--export=clinic_end,--export=clinic_get "$src" -o "$out"
fi
