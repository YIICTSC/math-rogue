#!/bin/sh
set -eu
case "${DICE_NATIVE:-0}" in
  1) exec "${CXX:-g++}" -std=c++17 -O2 -Wall -Wextra -Werror vendor/ppot-farkle-classroom-dice/score.cpp vendor/ppot-farkle-classroom-dice/game.cpp vendor/ppot-farkle-classroom-dice/native.cpp -o "${1:?native destination}";;
esac
exec "${CLANGXX:-clang++-18}" --target=wasm32 -std=c++17 -Oz -fno-exceptions -fno-rtti -fno-threadsafe-statics -fno-builtin -nostdlib -Wl,--no-entry -Wl,--strip-all -Wl,--export=dk_begin -Wl,--export=dk_tick -Wl,--export=dk_get -Wl,--export=dk_score vendor/ppot-farkle-classroom-dice/score.cpp vendor/ppot-farkle-classroom-dice/game.cpp -o "${1:?WASM destination}"
