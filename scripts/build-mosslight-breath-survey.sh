#!/bin/sh
set -eu
cc=${CXX:-clang++}
out=${1:-public/arcade/mosslight-breath-survey/core.wasm}
if [ "${MOSSLIGHT_NATIVE:-0}" = 1 ]; then
 exec "$cc" -std=c++17 -O2 vendor/fuopy-mosslight/survey.cpp vendor/fuopy-mosslight/native.cpp -o "$out"
fi
exec "$cc" --target=wasm32 -std=c++17 -O3 -nostdlib -fno-builtin -Wl,--no-entry -Wl,--strip-all -Wl,--export=moss_begin -Wl,--export=moss_tick -Wl,--export=moss_get vendor/fuopy-mosslight/survey.cpp -o "$out"
