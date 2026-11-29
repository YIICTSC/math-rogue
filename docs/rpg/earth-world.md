# Earth World — Phase 1A

Status: development-only foundation, NOT a playable geographic world. No actual map data fetched. The RPG title exposes a lazy preview only when debugEnabled is true. Existing fixed adventure world, saves, and transport are untouched.

## Design
- 1 m local horizontal coordinates, north = negative Z, 16×16 chunks, 256/512/1024 m bounded region. Local equirectangular projection with antimeridian wrapping; not global exact geodesy. Limit latitude to ±85°; later use suitable projections and shared region transforms.
- Source ID and region schema version form the cache/save key. Flat test provider explicitly labeled; real providers must introduce distinct source/version keys and immutable base dataset revisions.
- Packed height + surface arrays: 768 bytes of typed-array payload per chunk. No full-volume voxel allocation. Cache limits count array payload only, not JS overhead/GPU; temporary preview budget 2 MiB, general default 128 MiB. Persistent terrain caching not yet implemented.
- Edits stored separately in learning-rogue-earth-v1 IndexedDB with explicit null for removed blocks; preview accepts only four test materials and up to 20,000 edits per region. No auto deletion of edits; explicit saves. Cache clear never touches saved edits. Total persisted edit storage quotas, backup/export, multi-tab conflict handling remain future work.
- No external dependencies, textures, datasets, server changes, or automatic network access. Existing startup budget remains binding; later add production size diff and service-worker/precache audit. Target ≤5 MB added native app payload, no extra normal title network fetches. Lazy loading not sufficient proof of size.

## Next
1. Persistent terrain cache with transaction-safe byte accounting, quota and offline pinning; per-region versioned manifests and edit storage/export.
2. Integrate a bounded geographic terrain provider and region preview; verify data licenses, missing-data policy, request/caching limits and no automatic location transmission.
3. Adapt authoritative voxel queries, 2D/3D rendering and collision to region store without modifying normal map dimensions. No separate game simulation; reuse existing actions, inventories and Code Lab when supported.
4. Roads/buildings, real travel, then server/Peer sync, validation, classroom tests. No 40-player claim before load test.

## Validation
Run node scripts/test-rpg-earth-world.mjs; pnpm run audit:english:gate; pnpm run build; pnpm run server:build and actual browser preview/save tests before main. Existing AGENTS.md requires build before main; this branch is intentionally unmerged until verified.

## Phase 1B / 2 / 3A / 4A implementation
Persistent disposable tile cache in separate IndexedDB, payload budget 128 MiB/512 tiles, transactional LRU. DEM10B z14 PNG RGB signed centimetres per GSI specification, explicit missing value, nearest sample (not 1 m survey accuracy). On-demand 80 m window, at most 16 tiles per load, 1 MiB response limit, 30-second request window, no background downloads. Geographic preview is read-only; real terrain does not share test edits. Manual GeoJSON import (2 MiB, 20k vertices) shows road/rail/building/water outlines; no automatic OSM, no building voxels. User-selected coordinates and 64m local navigation. Cache-only mode, no guarantee of offline persistence under browser quota. No global provider yet. No licensed external dataset bundled. Attribution: https://cyberjapandata.gsi.go.jp/development/demtile.html and https://maps.gsi.go.jp/help/use.html ; verify storage/reuse conditions before production. Tests: node scripts/test-rpg-earth-terrain.mjs. Live fetch, IndexedDB, browsers, full build and capacity measurement remain unverified. Phase 5+ authoritative RPG integration, multiplayer, Minecraft import, global data and release QA still pending.

## Phase 5A / 7A
Lazy Three.js terrain mesh preview with drag rotation, same height grid as 2D, missing cells omitted, GPU objects disposed. This is NOT the normal RPG 3D world or a playable walking view. GeoJSON overlays remain 2D. Sponge v2 small structure import in existing BlueprintPanel, strict NBT and expansion limits (1 MiB), basic block mapping, unsupported blocks reported, explicit review before normal blueprint placement. No entities, command blocks, block entity data or arbitrary execution. Existing 8-per-axis / 48 non-air block limit preserved. Other schematic versions, large worlds, .mcworld, region files, direct WorldCraft import not yet supported. Test: node scripts/test-rpg-earth-schematic.mjs. Browser and actual file tests pending.

## Phase 8A / 9A
Official PNG tile paths corrected to dem_png/14 and dem5a_png/15. Optional DEM5A detail (coverage may be missing, no silent fallback) and DEMGM global overview (demgm_png/8, 512m sampling, 40.96km viewport) are separate cache keys. Global overview is not voxel terrain; no gameplay or 3D there. Source: https://cyberjapandata.gsi.go.jp/development/ichiran.html and https://cyberjapandata.gsi.go.jp/development/hyokochi.html . Added a build-size comparison gate: node scripts/verify-earth-world-budget.mjs BASELINE_DIST CURRENT_DIST. Requires real baseline and candidate builds and existing startup budget audit; no capacity measurement yet. The plan's Phase 6 online authority, complete Phase 5 gameplay, and full release remain open, not silently enabled.
