# Gakurodia: local field journal

The debug-only exploration field now has a Field journal button below the location badge. Before reading anything it shows only “0/2” and how the journal works. Opening an existing in-world observation via R or touch adds its localized title and note (the stone entry retains its existing route clue), if the device saves it. Re-reading never adds an extra entry. Back or Escape closes the journal and resumes exploration.

The existing offline v1 slot accepts an optional `discoveries` array with exactly these recognized IDs: `inscription` and `lookout`. Normalization removes unknown values and duplicates in a stable order, omits empty fields, and does not reset other valid data. If a write fails, the player may still read the observation, but no discovery is shown in the journal until they open the observation again and the write succeeds. Continue reloads saved findings; confirming a new journey starts with an empty journal. This has no rewards, network, learning statistics, new locations or new visibility.

- `node scripts/test-gakuro-fantasia-journal.mjs` checks legacy/corrupt/filled v1 values, strict allowlisting, failed writes and clearing.
- `CHROMIUM_PATH=... node scripts/test-gakuro-fantasia-journal-browser.mjs` goes through the real mini-game selector and router harness, including the disabled normal mode/direct route. Japanese PC starts at the normal spawn; English portrait and easy-Japanese landscape Continue from a legacy fixture outside stone reading range, then use the actual touch stick. The route leads from the stone through the village fork to the ridge.
- The browser checks 0/2, 1/2, 2/2, actual reading versus mere proximity, quota failure and retry, duplicate reading, continued position and Mina progress, and clearing on a new journey. `FANTASIA_JOURNAL_SHOTS` captures the actual test journal.
- Tests do not imply integration into a public build, a Full App smoke, or a physical mobile device.

## Northern trail continuation

The third observation uses the existing north road's endpoint (`8,-75`), far from the earlier bend. There is no new road, collider, scenery model or progression gate. As with earlier observations, only a stationary, grounded traveler within range can read it. The journal lists only things actually read and saved; there is no new destination hint or empty placeholder. A two-entry v1 save opens as 2/3 with its existing entries, and the same v1 slot adds the allowlisted `northOverlook` ID after a successful read.

The updated journal browser test follows all three points, reloads the old two-entry shape before walking to the third, and checks storage failure/retry at the new site. `node scripts/test-gakuro-fantasia-north-overlook.mjs` also covers the terrain route, reach/grounding boundaries and the distinction from the existing lookout. Product routing and debug gates are unchanged.
