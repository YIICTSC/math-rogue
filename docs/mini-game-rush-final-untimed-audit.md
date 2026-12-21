# Final legacy host-owned-clock cabinet audit

Base `466ab396992eb9bdb6fd2312c134d9f77487b06d` (117 staged games). Jikkuri uses the existing numeric start/reset argument with variant 2. Values 0 and 1 preserve full and ordinary Rush behavior. No change to saved data or public exports.

| Cabinet | Old timer that does not run in Jikkuri | Actual route, verdict or hazard still required |
|---|---|---|
| Rift Glowlane | 660 simulation ticks; removes elapsed score bonus | Illuminate each lamp in range/line-of-sight and physically reach exit. |
| Sirene Tide Lantern | 540 simulation ticks; removes elapsed score bonus | Genuine wave charging and gate opening, exit and actual HP loss remain. Tide/foe movement continues. |
| MicroTD Garden Lab | 26,000 ms; hides elapsed HUD strip | Place sigils, release and clear two real waves; leakage still depletes lives. |
| DownDraft Shaft | 28 s / 1,680 simulation frames | Dive through at least two authentic soft ledges and reach exit; ordinary fall or moving hazards still exhaust lives. Shaft scrolling is intrinsic. |
| Lagunita Lakeshore | 26 s / 832 simulation frames | Town production/citizens and constructions still take actual advances and spending; shows in-game day count instead of countdown. |
| Tackle Box Pilot | 22 s / 1,320 simulation frames | Actual timed cast/bite, force/reel and escape checks remain; mask/save rules unchanged. |
| Dazzle Glasswind | 26 s / 1,300 simulation frames | Natural pit and damage loss remain; authentic key/exit movement is still required. |
| Star Peg Solitaire | 29 s / 1,740 simulation frames | Complete real puzzle; only one peg in center clears, moves and undo preserved. |

TrollyFishPilot (`tc_reset`), PixelPortalPilot (`pa_reset`) and OctetNightPilot (`oct_reset`) already send the host flag through to native and use it to suppress each timer at the engine level. They need no additional renderer, code or binary. Jikkuri must still pass `hostOwnsDeadline` to all three via the shared host. Native horizon tests do not replace the browser entry-point proof or physical hardware.
