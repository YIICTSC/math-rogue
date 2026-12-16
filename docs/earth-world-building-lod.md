# Earth World: preserve mapped building footprints at reduced detail
Only the distant renderer changes. Before, 2/4 m samples could skip a small mapped polygon or make a sampled roof several meters larger. The new shell reads the existing one-meter building grid, leaves holes and non-building cells empty, and greedily combines adjacent roof and wall faces at equal height and existing color. Established footprints, heights, palettes, near windows/doors, collisions, bridge/roads/vehicle behavior, project and save format, and chunk wire bytes are not changed. The shell is not meant to retain small windows, appendages, or interiors at a distance; no geodata records are added.

## Reproducible comparison
The figures below use 7×7 chunks around the built-in Narita/Tomisato pack centers, an unchanged recorded Geofabrik/OSM vector pack, and a synthetic flat elevation baseline. Patches applied to Giza, building photos/address data, and older façade color/type prototypes are not involved.

| Region | Exact roof-height cells (old → new) | Non-building cells previously overdrawn → new | Far faces (old → new) | Near reference faces |
| --- | ---: | ---: | ---: | ---: |
| Narita | 2,777 → 4,319/4,319 | 617 → 0 | 1,948 → 2,876 | 78,917 |
| Tomisato | 3,488 → 4,281/4,281 | 588 → 0 | 1,474 → 1,819 | 37,381 |

These are roof-grid cells, not counts of distinct physical buildings or estimates of municipality-wide coverage. Far geometry has more detail than the old samples but uses 3.6–4.9% of the near mesh's face count in these windows. The isolated scripts include small synthetic homes, schools, public and untyped structures, a courtyard, chunk boundaries, a removed roof, and a legacy wire round-trip.

Run `node scripts/test-rpg-earth-building-lod.mjs`. The historical revision `c2e00de036f86e7947b1c9994e44a96e578c4dfd` enables A/B comparisons; the current footprint regressions are still tested without it. For the local browser proof, use `CHROMIUM_PATH=… QA_OUTPUT=… node scripts/test-rpg-earth-building-lod-browser.mjs` with that baseline revision and the existing local vector-pack bytes. The browser uses actual RPG rendering with fixture-only synthetic elevation; no external service, public check, physical school device, or multi-peer session is involved. Missing source coverage still requires a separate approved source-selection project; this change does not fill it by inference.
