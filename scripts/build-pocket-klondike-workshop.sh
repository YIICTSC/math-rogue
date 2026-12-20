#!/bin/sh
set -eu
out="${1:?output WASM required}"
"${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -Oz -ffreestanding -fno-builtin -fno-exceptions -fno-rtti -fno-threadsafe-statics -nostdlib \
 -Wl,--no-entry -Wl,--strip-all -Wl,--export=kc_reset -Wl,--export=kc_cmd -Wl,--export=kc_read -Wl,--export=kc_len -Wl,--export=kc_card \
 -Wl,--export=kc_hidden -Wl,--export=kc_legal -Wl,--export=kc_saved -Wl,--export=kc_data -Wl,--export=kc_dump -Wl,--export=kc_restore \
 vendor/andy-oneill-solitaire/workshop.cpp -o "$out"
