# Tres: Number Tile Merge

Original Learning Rogue adaptation of the narrow MIT-licensed Tres rule reference by Casey Gold (cajogold), pinned to 8befbc9f536d2e0e8c61ae58d05e8f7840e1afdc. See SOURCE.txt and COPYING.txt. No upstream ROM, visual/audio content, original board assets, or protected branding ships.

- Rush target: make a 12 tile by actual adjacent one-square merges. A blocked board is a genuine loss. Managed host time and untimed Jikkuri are distinct.
- Complete version: eight individually authored challenges (12–192), recorded best and unlocked boards, plus unlimited play with repeatable but changing deals and endless records. No false score reward on normal challenge loss.
- Four directions are one-square sweeps. 1 can merge with 2; identical values 3 or higher can merge. Unchanged move consumes no preview tile; every changed move puts the preview at one actually vacated far edge. A displays the rules, B closes rules; menu pauses full play only. Numeric tile graphics and next preview use 128×64 LCD, original and pocket palette, all three language modes. Silent by design.
- Test proof: independent JS rules/search, native/WASM exact traces, real keyboard/touch in Chromium and WebKit, five display geometries, actual short and full outcomes, persisted saves, new endless deal, and real WebP from two actual legal moves.
