# Legacy trial clocks and genuine fail states

The Jikkuri opt-in is only relevant to a short trial. A normal Rush short trial retains start variant 1, and full games keep variant 0 and use the same saves and inputs. The four opted-in adapters use already-numeric start arguments with value 2, without new WASM exports. No game should turn an overall timeout into an artificial loss, reset or success. All short trials may be left through the host's manual give-up affordance.

## Routed wrappers

| Component | Old local deadline | Jikkuri behavior |
|---|---|---|
| ResearchRallyPilot | 120,000 simulation ms (vehicle_web.cpp phase 5) | Remove phase 5 deadline; two physically driven gates still required, lap timings still measured/capped as before; abandoned run is the player's decision. |
| ReverseMermaidHockeyPilot | 450 frames regardless of score | Remove 450-frame forced loss; a genuine rival goal still loses; a genuine own goal still wins, exactly one target in trial. |
| StellarImpactPilot | 840 ticks regardless of hull | Remove 840-tick forced loss; genuine hull loss remains; still requires two relays and a real stasis activation. |
| PoopPanicPuddlePark | 540 ticks to decide PASS/TIME | Collect seven objects to clear immediately; seven simultaneous unattended objects still trigger crowd loss. No local time for Jikkuri is drawn. |

## Other short trials

| Component | Runtime terminal policy retained |
|---|---|
| HollowPilot | Fatal squeeze/collision loses; goal also requires complete native cycle. |
| FlappyBallPilot | Native obstacle collision loses; actual successful passage scores. |
| PawnPathPilot | Native maze result for depleted health; first completed course wins. |
| WaterlinePilot | Only complete irrigation qualifies; unsolved water pattern does not set a native timeout. |
| CloudGardenPilot | Resource/exposure rather than a deadline: game-over requires zero elements, clouds and plants together in rules.inc. Endure frames are soil/weather behavior, not clock-only game over. Actual player-made rain and sprout required. |
| RooftopRescuePilot | Native collision/crash, no known clock-only loss. Chopper timeout in adapter gates rope movement; not a round limit. |
| MazeRiderPilot | Only arriving at exit clears; movement route, not wall-time. |
| JoineryPilot | Complete piece outline, no aggregate clock result. |
| LightGreenhousePilot | Complete laser circuit; no aggregate clock result. |
| StarCrossPilot | Solve constellation; no aggregate clock result. |
| MontanaStudyPilot | Exhaust the finite three-deal budget; actual matching result, not time. |
| PocketchiPilot | Actual qualifying event; does not emit a clock loss. |
| ArduSkiingPilot | Three physical gate passes/attempts end trial, two successful gates required; full-only 4,800-tick snowcourse is untouched. |
| LogixPilot | Correct circuit verifies; no aggregate clock result. |
| SparkChimeSchool | Per-question buzz/answer/reveal windows are core competitive timing; rivals may claim, and winning requires two correct of three. No overall clock added. |
| StarlampBeatLab | Notes and miss windows are intrinsic rhythm; natural end at end of chart, not a host deadline. |
| GermanWhistLanternLibrary | Finite hand/tricks, relative score. |
| FantasyRampageFourLights | Finite tactical rounds, compare score; reveal countdown flips to next move, not an independent game-over deadline. |
| BananaRockerBalance | Angle breach/physical tip; staged timing is player balance motion. |
| ArduDemonStarvault | HP depleted from enemy/collision. |
| UndertowBeaconPilot | Turn-based enemy/terrain result; no idle clock. Enemy phase ticks animate/resolve the turn. |
| JumpBoy2Pilot | Lives depleted from hazards; physical key route wins. |
| TilesMosaicPilot | Finite piece bags and placements; no idle clock. |
| GoHomeSpecimenLab | Complete tile objective; no aggregate clock result. |
| IncherPilot | Lives depleted; death animation delays transition only. |
| FloorFallPilot | Fall through floor on invalid cell/depleted durability. |
| SantaPackerPilot | Resolve actual packing arrangement; no aggregate clock result. |
| KnightMovePilot | Fall through hole loses; ordinary elapsed is only recorded. |
| RingPuzzlePilot | Completed board required; elapsed is display/score only, not a deadline. |
| BreakoutVPilot | Natural lost-balls game over; actual brick broken clears. |
| SpirePilot | Platform fall; native score gate validates climb. |

## Proof at the original 117-game baseline

Isolated build run [50896780554](https://github.com/YIICTSC/math-rogue/actions/runs/50896780554) used Ubuntu 24.04 / Ubuntu Clang 18.1.3 (1ubuntu1) and Node 22.18.0. Each WASM was rebuilt twice and compared exactly. The four builds matched packaged baseline exports and default mode 0/1 state on neutral and rotating-input tapes (4,100 frames each). Variant 2 passed tests beyond all four prior deadlines without a fake win, plus real rival-goal loss in hockey, real collection win after the old Park deadline and real crowd loss in Park. The proof's baseline directory argument must point at the files from commit `466ab396992eb9bdb6fd2312c134d9f77487b06d` when rerun from a checkout that already includes the new WASMs. Shared routing, actual launcher and physical-device verification are separate.

| Binary | SHA-256 |
|---|---|
| ardu-racer | 25ad8226d08498b0db9ef2a412e8b4bb5787fcc01b2ccb5814cc9d801f5f61e9 |
| reverse-mermaid-hockey | c5957eba7a098864405e6ee12fb4e10ef250de83cb607479688644bc05baee18 |
| stellar-impact | ea21026eea9c63db114422910195297ff933488e497f2941bd8a64d89b092145 |
| poop-panic-puddle-park | d50e933a667683fb6273bcf508d5d36ab95e630513470a6e0b225ec8c22fb1bc |
