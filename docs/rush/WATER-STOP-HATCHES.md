# 給水便の停車ハッチ / Water Stop Hatches

Original overhead irrigation game for Learning Rogue. Drive to the flashing bay, press A to chock the cart, then B to pump. Both tanks must actually fill. Steering is blocked while the wheels are chocked. B pauses without discarding water; pulling away midway spills the load. Three spills end the run. Finish two stops in the trial, or clear eight original full routes, with real goal checks and saved progression. In じっくり the host removes the timer, not the spill rule.

- JP: 停車して、2つのタンクを満たそう。
- EN: Park and fill both tanks.
- Kana: とめて、ふたつの タンクを みたそう。

Reference only: [Space Cab (Arduboy)](https://github.com/Press-Play-On-Tape/SpaceCab/blob/928747e379fd91e95ba332b0200e9b1641e5b99c/SpaceCab/SpaceCab/SpaceCab_Play.ino#L5-L14), Vampirics / filmote, BSD-3-Clause. Only the abstract immobility while loading is referenced; the original license wording and blank 2017 holder field are unchanged. No source code, physics, goals, assets, ROM, art, maps or audio are used from it. No endorsement is implied. Independently drawn 128×64 gameplay and original Web Audio.

Reproduce with `sh scripts/build-water-stop-hatches.sh <output.wasm>` using clang++-19 and `HATCH_NATIVE=1 sh scripts/build-water-stop-hatches.sh <native>` for native parity. The thumbnail is a nearest-neighbor lossless 256×128 copy of the real gameplay framebuffer at first stop, pump flow frame 12, not a mockup. Registration is separate.
