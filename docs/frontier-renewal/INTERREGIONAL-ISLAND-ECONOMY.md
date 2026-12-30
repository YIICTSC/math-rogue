# One Block — interregional trade inside a fourteen-day economy (W121)

## What is proven

W116 established that two residents, canteen, oven, inn and cistern/henhouse
can operate during the same fourteen-day real browser journey, receiving
guest payments from two already discovered regions. This separate acceptance
mode adds **four actual player-initiated regional market exchanges during
the fourteen-day interval**, retaining that food, work, inn and shortage
cycle. It does not alter production rules, game assets or save schema.

The prepared starting island is exactly the existing legal W116 fixture,
built by genuine one-block transitions from one tile. Model preparation
includes travel and discovering the grove and coast; the measured period
contains direct UI actions only. These are **pier-merchant exchanges, not
new outbound travel during the measured period**. The island and normal
adventure saves remain independent; there is no injected resource, time,
resident, state transition, or synthetic completion during the activity.

The player selects the pier, opens the market, chooses each region,
exchanges actual finite stock and checks a real receipt. Both addresses
have sold-out buttons after exchange, and the next day's different offers
are available again. Two different day parities exercise both offer sets:

| Day | Grove | Coast |
|---|---|---|
| 28 | 2 grain → 4 wood | 3 stone → 4 grain |
| 35 | 3 stone → 5 wood | 3 seed → 5 grain |

The total merchant contribution is +9 wood, +7 grain, −6 stone and −3 seed,
with no clock advance per transaction. The test compares exact quantities
and full receipt fields for each transaction, daily limits, chronological
ledger, and title restore immediately after each round. The subsequent
baking/guest-hosting loop actually spends the finite wood and grain from
the shared stock. Since the prepared settlement has starting reserves,
this does **not** claim the trades alone were necessary to prevent shortage;
it demonstrates actual contribution to a conserved supply ledger, not
separate per-item provenance. Three pantry-shortage days choose supper
instead of booking a guest; twice the player cooks eggs to restore meals.

## Running

`ISLAND_INTERREGIONAL=1 ONE_VIEW=390 node scripts/test-frontier-one-block-guesthouse.mjs`
and the same with `ONE_VIEW=1200`. `SHOTS=/path` records actual screens;
`CHROMIUM_PATH=/path` uses an existing Chromium binary.

Existing `ISLAND_ECONOMY=1`, `LONG_ISLAND=1`, guesthouse, orchard,
nursery, contract and freight-pact paths remain active with their previous
assertions. New runs are separate processes in the same island-lifecycle
CI shard. Physical-device checks and genuine fresh-start/UI-only
construction, outbound excursions in this time interval, seasonal
crossovers, full-year progression, all play styles and all 32 requirements
remain separate acceptance work.

## Local results (2026-12-31)

Both 390×844 touch and 1200×850 desktop passed in Japanese, with identical
ledgers: each day 26→40, 336 hours, 218 real saved updates, six full title
restores, four exact local/remote-region merchant receipts, 12 reserve
bakes, two stocked days, 11 stays (6 grove, 5 coast; 10 prepaid), three
voluntary closed days, 14 dinners, two egg batches/two cooking batches and
one water batch. Stock: soil 491→506, wood 270→278, stone 243→236, plank
1→1, seed 68→77, grain 47→43, provisions 12→0.
No unexpected JS exceptions, ordinary save raw unchanged. No new
core gathers, no outbound trips, no currency was introduced.
Each actual market exchange and final stock conservation were checked,
not inferred merely from a visible receipt. Formal CI remains pending.
