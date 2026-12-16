# Narita expressed grade regression

The deterministic test is `node scripts/test-rpg-earth-expressway-junction.mjs`.
It checks the road car and buggy on both decks, physical clearance and parking,
the IC ramp in both directions, chunk seams, and backward-compatible wire data.

Optional geographic verification:
```sh
node scripts/test-rpg-earth-narita-overpass-live.mjs
NARITA_AIRPORT_JUNCTION=1 node scripts/test-rpg-earth-narita-overpass-live.mjs
```

The first route uses the repository's Narita vector pack, around 35.7662303, 140.3275712:
the East-Kanto Expressway and the mapped road below it. The second exercises the
mapped Narita airport junction connector. Elevation is fetched by the same Earth
World provider (successful local run used GSI DEM5A). The renderer and vehicle
share the same generated column/deck data. This is a test of wheel travel through
generated cells, not a claim that all mapped interchanges have been checked.
OpenStreetMap contributors supply the linked road geometry; the regional vector
manifest records the source. Do not treat missing map tags as a proven junction.
