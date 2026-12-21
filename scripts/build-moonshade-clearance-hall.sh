#!/bin/sh
set -eu
cc=${CXX:-clang++}
out=${1:-public/arcade/moonshade-clearance-hall/core.wasm}
if [ "${MOONSHADE_NATIVE:-0}" = 1 ]; then
 exec "$cc" -std=c++17 -O2 vendor/dir3kt-moonshade/hall.cpp vendor/dir3kt-moonshade/native.cpp -o "$out"
fi
exec "$cc" --target=wasm32 -std=c++17 -O3 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--strip-all -Wl,--export=hall_begin -Wl,--export=hall_tick -Wl,--export=hall_get vendor/dir3kt-moonshade/hall.cpp -o "$out"
