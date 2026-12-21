#!/bin/sh
set -eu
cc=${CXX:-clang++}
out=${1:-public/arcade/ridge-rope-partners/core.wasm}
if [ "${ROPES_NATIVE:-0}" = 1 ]; then
 exec "$cc" -std=c++17 -O2 vendor/felipe-ridge-rope/partners.cpp vendor/felipe-ridge-rope/native.cpp -o "$out"
fi
exec "$cc" --target=wasm32 -std=c++17 -O3 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--strip-all -Wl,--export=rope_begin -Wl,--export=rope_tick -Wl,--export=rope_get vendor/felipe-ridge-rope/partners.cpp -o "$out"
