#!/bin/sh
set -eu
cc=${CXX:-clang++}
out=${1:-public/arcade/saltwind-barter-ports/core.wasm}
if [ "${SALTWIND_NATIVE:-0}" = 1 ]; then
 exec "$cc" -std=c++17 -O2 vendor/bert-saltwind/salt.cpp vendor/bert-saltwind/native.cpp -o "$out"
fi
exec "$cc" --target=wasm32 -std=c++17 -O3 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--strip-all -Wl,--export=salt_begin -Wl,--export=salt_tick -Wl,--export=salt_get vendor/bert-saltwind/salt.cpp -o "$out"
