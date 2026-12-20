#!/bin/sh
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
p="$here/vendor/poevoid-spark-chime"
out="${1:?output path required}"
if [ "${SPARK_NATIVE:-0}" = 1 ];then
 exec "${CXX:-g++}" -std=c++17 -O2 -Wall -Wextra -Werror "$p/bell.cpp" "$p/chime.cpp" "$p/native.cpp" -o "$out"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -O2 -ffreestanding -fno-exceptions -fno-rtti -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=sc_begin -Wl,--export=sc_step -Wl,--export=sc_get \
 -Wl,--export=sc_claim -Wl,--export=sc_point "$p/bell.cpp" "$p/chime.cpp" -o "$out"
