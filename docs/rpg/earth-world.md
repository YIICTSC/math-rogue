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
