# Host-owned-clock cabinets: Jikkuri audit (older subset)

Branch base: `466ab396992eb9bdb6fd2312c134d9f77487b06d`. `hostOwnsDeadline` only changes how a native end is reported; in these engines it never disabled native elapsed deadlines. Passing `untimedTrial` therefore opts seven native short variants into flag `2`. No export list, save key, normal short variant `1` or full variant `0` is removed or repurposed. The wrapper uses one flag for the finite-course verdict without changing Shadow's core.

| Cabinet | Native short constraint revised | Unchanged genuine play rules |
|---|---|---|
| BuckClockwork | 26-second ride-wide ceiling; remove the seconds badge | Each prompt still has a response window; eight genuine hits clear, three wrong/late strikes lose. |
| FarkleClassroomDice | 1,080 ticks; preserve the no-clock score-table hint | Two real turns and score requirement; failed/empty turn and non-qualifying bank remain genuine outcomes. |
| RainGardenRelay | 750 ticks, numeric display and progress bar | Rain continues, tank capacity, positional catch and west/east delivery windows still apply. Both real deliveries are required. |
| ClockworkArcLab | 660 ticks and seconds display | Oscillating hazard, physical jumps and braces, samples and actual depleted hearts are unchanged. |
| LetterpressPaths | 840 ticks; the seconds label becomes the normal score counter | Pickup/delivery, moving platforms, conditional press opening and glove depletion all remain. |
| SatelliteRelay | 750 ticks; the seconds label becomes the normal score counter | Genuine position/form match, lock dwell time, obstacles and switch/delivery inputs remain. |
| CatacombArchive | 780 ticks plus related time objective bonus in Jikkuri only | Navigate actual maze, collect required specimens and reach real exit. |
| ShadowBreezeMail | No change to native script: `course.last` is the end of the authored run after obstacles have passed. | Life loss and failing the final dodge-count objective are valid terminal outcomes. Jikkuri reports the actual verdict instead of waiting for a host timer that won't run. No loop of an empty course, no fabricated fail or win. |

Build proof compares GHA Ubuntu 24.04 / Clang 18 and Node 22.18.0 deterministic double builds, identical exports and normal/full snapshot fields under two variants of 1,300-frame input sequences. Proof script accepts an explicit second argument for the original arcade directory when rerun from a checkout that already includes packaged changes. The engine-level proof is separate from shared launcher integration, hardware and production verification.

Verified build [50897625535](https://github.com/YIICTSC/math-rogue/actions/runs/50897625535); beyond the old deadlines the proof collects and delivers to both Rain gardens, authenticates all Satellite remote nodes and traverses the maze to the Catacomb exit. Buck eight correct prompts and the three genuine strikes both remain terminal. Farkle still takes scoring selection; Clockwork still jumps; Letterpress still loads the actual letter after the old deadline.

| Binary | SHA-256 |
|---|---|
| buck-clockwork | 264f8498d1009b4ef80d305765dc86c0030307f087bfbc41c57bb48fdbdb34aa |
| farkle-classroom-dice | a89dd01a30da73636782d5c6ef48cfce998305666cc3f336b2ffb41fcacc0037 |
| rain-garden-relay | 6a7dcb104964be686fdb6959b13fbff8ea51da893044cbd9723f87124148db34 |
| clockwork-arc-lab | 340572d71856a6c40bd867fdee96a8bdbc3131ad1274cc5147525cf3365514f9 |
| letterpress-paths | f49cca030e14e0606c63d34bc474cf823ff317c37e012c6537514dabfa82dd32 |
| satellite-relay | ecd0ff9d4893eecf235a483793f7f50713678448ecca511d37feb5c77628533f |
| catacomb-archive | 9bec4f463b45c3c4b46273d328a65160d70e5dc3366a7ec6071c483781047288 |
