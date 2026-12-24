# Bridge Builder: After-school Skyway
Standalone Learning Rogue adaptation of one mode from LATE (core1024 / Владимир Борисов). Title credit, original MIT text, pinned source/README hashes and scope are in public/arcade/bridge-builder-skyway. No other LATE mode, original ROM, Stick Hero expressive material, trademarks/design, or audio is included. New school rooftop skyline/courier/ledges, keyboard/gamepad/touch-hold input, native integer state machine. No source audio, no new generated music or effects.

- Hold A: bridge extends one pixel every three simulation ticks; let go: visible rotation, then autonomous crossing.
- Landing is determined by the bridge tip against the receiving ledge's physical interval. Under/over both genuinely fail; an exact center scores +50 on top of 100. 
- Short trial: two consecutive successful bridges. Full: eight successive varied spans; records (points, consecutive crossings, exact-center count) retained on ordinary exit and reload, with route variations on retries.
- Host timer is external (ordinary 16 s). Jikkuri has no deadline; host expiry cannot end an untimed game. No false win. B pauses/resumes in full mode.
- Deterministic 128×64 LCD, three languages including kana, monochrome and pocket color with shape-based center mark. Common cabinet A/B and 44px inputs, responsive 5-size validation. Actual game LCD canonical thumbnail rather than an invented illustration.
