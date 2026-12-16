# Earth World expressway continuity checks

The updated generator uses a shared grade profile across chunk boundaries, preserves mapped lower roads and headroom under bridges, and distinguishes toll canopies from solid buildings. This is not a survey-grade map or an exhaustive check of every expressway in Japan.

## Reproduce the checks

- `node scripts/audit-rpg-earth-expressways.mjs --self-test`: offline, deterministic gate for a westbound route, stacked start decks, missing supports, and incomplete vectors.
- `node scripts/audit-rpg-earth-expressways.mjs tomisato --trace --record=/tmp/tomisato-map`: opt-in live diagnostic with a bounded provider request budget.
- `node scripts/audit-rpg-earth-expressways.mjs tomisato --trace --replay=/tmp/tomisato-map`: repeat against identical captured responses without network requests. Run the same script under both revisions for meaningful comparisons.
- `node scripts/audit-rpg-earth-expressways.mjs --all`: representative routes. The JSON manifest option `--anchors=...` accepts additional anchors. Provider failures and unmapped data are inconclusive, not accepted results.

## Representative verification

National vector build 20261027; fallback and raster availability may vary with providers. Reruns with captured responses validated Tokyo-bound Tomisato IC (720 m), Sapporo South IC, Zentsuji IC, Dazaifu IC, and Kitanakagusuku IC (180 m each). The same ordinary-car implementation also passed live checks at Furukawa IC, Ichinomiya JCT, Kobe JCT, and Hiroshima JCT (180 m each). Total coverage 2,160 m across nine sites. Separate reciprocal tests exercised both floors at a crossing and the off-road buggy below the Sapporo South canopy. At the shared first 310 m near Tomisato IC, the greatest difference between 5 m samples changed from 3 m to 1 m; old generation stopped after 310 m, updated generation traversed 720 m. That local comparison says nothing about the grade of unaudited parts of the road system.
