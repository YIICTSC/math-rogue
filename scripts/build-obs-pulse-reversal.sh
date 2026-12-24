#!/usr/bin/env sh
set -eu
out="${1:-public/arcade/obs-pulse-reversal/core.wasm}"
src=vendor/learning-rogue-obs-pulse-reversal/pulse.cpp
if [ "${PULSE_NATIVE:-0}" = 1 ]; then
 "${CXX:-clang++-19}" -std=c++17 -O2 -Wall -Wextra "$src" vendor/learning-rogue-obs-pulse-reversal/trace.cpp -o "$out"
else
 "${PULSE_CLANG:-clang++-19}" --target=wasm32 -std=c++17 -Oz -nostdlib -fno-builtin -fno-exceptions -fno-rtti -Wl,--no-entry,--strip-all,--export=pulse_begin,--export=pulse_step,--export=pulse_end,--export=pulse_get,-z,stack-size=131072 "$src" -o "$out"
fi
