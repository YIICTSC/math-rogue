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

[Native proof #50898583905](https://github.com/YIICTSC/math-rogue/actions/runs/50898583905) rebuilt each asset twice in Ubuntu 24.04 / Clang 18 (Node 22.18.0). Compared baseline full/standard short exported snapshots over two 2,100-frame input tapes in each mode. Added authentic Jikkuri actions beyond old deadlines, real late route clears in MicroTD, Tackle, Dazzle and Star Peg, real Dazzle pit loss and unchanged DownDraft travel/exit and genuine idle fall (where fall can end the round earlier than the former timer). This proof does not cover the shared browser launcher.

| Asset | SHA-256 |
|---|---|
| rift-glowlane | 17c1d14059a52e6abe39e65efc35fa49995c77d7193ca745c93bc2b46fd4c207 |
| sirene-tide-lantern | 935b70cf32a1c002a83931bfba15e56627cc1386f3b5905b1c4a87b8351e803a |
| microtd-garden-lab | 3c331656cf0785b9d4004d66a864b4ad45b228709de3f91059c6d987817879ce |
| downdraft-shaft | c2514501b4f02665ac4b475e4f56e28c58074f185e167afbe997d1f98891b6ea |
| lagunita-lakeshore | 1ff19a5218d30a40e5a3ae6d7b038fd69a46aded9e84c029a0bb21893e86f3d1 |
| tackle-box-pilot | 951f133f8916061b21bfb029082093c87bc6aa86e9ed6022ddbfac1e37665a5d |
| dazzle-glasswind | 64245e745a582c9cf137613487cc4d83c097c83c6387f5a012b63528ba25c5f6 |
| star-peg-solitaire | 139f8e7383dde6de06d5b2e3ceb9e454907dedd72ec1528c29e64d403fc5a402 |
