#!/bin/sh
set -eu
s=vendor/tako2-paperwing
if [ "${PAPERWING_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -std=c++17 -O2 "$s/core.cpp" "$s/native.cpp" -o "$1"
else
 zig=${PAPERWING_ZIG:-zig}
 version=$("$zig" version)
 [ "$version" = '0.12.0-dev.1286+cc394431a' ] || {
   echo "Paperwing byte-pinned compiler requires Zig 0.12.0-dev.1286+cc394431a, found $version" >&2
   exit 1
 }
 "$zig" build-lib "$s/core.cpp" -target wasm32-freestanding -O ReleaseSmall -dynamic -rdynamic -fstrip \
  --export=wing_begin --export=wing_tick --export=wing_get -femit-bin="$1"
fi
