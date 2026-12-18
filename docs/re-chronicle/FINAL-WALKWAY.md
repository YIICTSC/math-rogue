# 終端の渡り廊下 / Final Walkway
Postgame side route only. The real campaign's existing `daybreak` ending and school return are unchanged.

- Starport → Lamplit Crossway. Rooftop Market → Rainwind Pennants (optional cross-link).
- High route: Pocketwatch Bridge (staggered stair and moving ferry as alternatives) → Rising Turntable (board the full-height lift or climb the side staircase) → Wayhome Archive.
- Low route: Lamplight Boardwalk (main path) / Rainwind Pennants (market connection) → Wayhome Archive.
- First Bell Landing is an optional final landmark. After walking through the high turntable and low boardwalk, the next two doors permanently open: the bell landing to the original school's hall, and the archive to the underwater works' ore weir. Each door has a reciprocal return. No new ending reset or canonical character requirements.
- Departures/destinations, open condition, narration labels, atlas coordinates, and scene object footprints are defined in `finalWalkwayRooms.ts`. Door lights and moving platform visuals use the same phase/camera/position as the engine.
- `starportFinalGate` lives in the Starport route list. `marketWalkwayGate` lives in the Rooftop Market route list. The Final Walkway owns reverse sides, not duplicate route IDs.
- Validate an integrated source tree: `node --experimental-strip-types scripts/test-re-chronicle-final-walkway.mjs` then `node --experimental-strip-types scripts/test-re-chronicle-final-walkway-render.mjs`.
