#!/bin/sh
set -eu
s=vendor/ppt-constellation-junction
if [ "${JUNCTION_NATIVE:-0}" = 1 ]; then
 "${CXX:-c++}" -std=c++17 -O2 -Wall -Wextra -Werror "$s/core.cpp" "$s/native.cpp" -o "$1"
else
 zig=${JUNCTION_ZIG:-zig}
 version=$("$zig" version)
 [ "$version" = '0.12.0-dev.1286+cc394431a' ] || {
  echo "Constellation Junction requires byte-pinned Zig 0.12.0-dev.1286+cc394431a, found $version" >&2
  exit 1
 }
 "$zig" build-lib "$s/core.cpp" -target wasm32-freestanding -O ReleaseSmall -dynamic -rdynamic -fstrip \
  --export=junction_begin --export=junction_tick --export=junction_get -femit-bin="$1"
fi
