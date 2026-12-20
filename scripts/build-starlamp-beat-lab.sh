#!/bin/sh
set -eu
if [ "${STAR_BEAT_NATIVE:-0}" = 1 ]; then
 exec "${CXX:-g++}" -std=c++17 -O2 -Wall -Wextra -Werror vendor/shiyouganai-starlamp-beat/rhythm.cpp vendor/shiyouganai-starlamp-beat/judge.cpp vendor/shiyouganai-starlamp-beat/native.cpp -o "${1:?native path}"
fi
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -Oz -fno-exceptions -fno-rtti -fno-threadsafe-statics -fno-builtin -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=rb_begin -Wl,--export=rb_tick -Wl,--export=rb_get -Wl,--export=rb_note -Wl,--export=rb_judge vendor/shiyouganai-starlamp-beat/rhythm.cpp vendor/shiyouganai-starlamp-beat/judge.cpp -o "${1:?WASM path}"
