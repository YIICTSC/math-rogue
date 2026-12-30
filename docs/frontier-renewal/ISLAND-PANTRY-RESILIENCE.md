# W125 — allocation and finite-grain recovery

At the communal kitchen, beside the usual evening meal controls, players may
choose **Free allocation** (the old shared pool) or **Supper first**.
With supper first, the reserve is precisely one supper for the player and
residents whose homes can reach the kitchen. The reserved amount is a target,
not extra food: if actual stock is lower, the business surplus is zero.
Guesthouse bookings, bakery shipments and freight dispatch must leave that
amount in the pantry; no completed/pending orders are cancelled. The player
may still eat, make food, hold supper, spend on resident work, or depart on a
ground excursion. The policy reserves the next supper even after today's
meal, and therefore does not promise that food is immune to personal use.
The kitchen displays actual shortage and grain/wood stock; the pier,
inn, shipping and freight displays identify the reserve/surplus. Switching back
to free allocation restores the original rules. Changes require physical
proximity to the kitchen and the current save revision, and cost no time,
food, rewards or currency.

The optional `pantryPolicy: 'supper-first'` is serialized only when chosen;
old v6 files have no new field and behave unchanged. Invalid saved policies,
unknown choices, stale revisions, remote changes and changes during excursions
or defence are rejected by the ordinary transition engine. No art/audio,
game body, ordinary adventure save, work/meal/cargo accounting or new reward
is introduced.

## Reproduction and evidence
`ISLAND_RESILIENCE=1 ONE_VIEW=1200 CHROMIUM_PATH=/path/to/chromium node scripts/test-frontier-one-block-guesthouse.mjs`
(and 390, 568, 844). Existing 38-floor legal two-resident settlement fixture
is further depleted by 23 real daily rotating grove grain barter transactions:
grain 47 → 1, wood 240 → 288 (alternating timber/seed offers);
actual settlement is saved. This is a prepared fixture, not a true-new
island. No balances are injected. Existing shipment and trade ledgers remain
valid.

Each browser actually serves three suppers (12→3), chooses supper first,
restores the exact save, walks to pier and observes the bakery shipment
disabled, returns to kitchen to choose free allocation, ships three provisions
to grove (3→0), restores supper first, and sees both insufficient supper and
the oven blocked by grain shortage. Ground expeditions to grove and coast
gather two sites each and return +7 wood / +7 grain (12h / 16h ground, plus
2h departure and 1h boarding). Cargo credit occurs only on real return.
Four ordinary manual bakes consume all 8 grain and 4 wood, providing 12
portions for four further suppers. Initial 288 wood +7 sale +7 return −4
bakes = 298; grain 1 +7 −8 = 0. Seven actual suppers, 185 hours of
play (more than 7 days), seven exact restores including mid-trip, no unrelated
ordinary save changes, no JS exception and no free resources. This validates
finite grain, not permanently sustainable self-sufficiency; other legal
recovery methods (garden, barter etc.) are intentionally left available.

Models retain 432 existing route enumerations and compare 52 pantry
stock/cost combinations under each policy, stale/remote/invalid choices,
and a legal same-state inn booking refused by reserve but accepted under
free allocation. Direct physical freight UI is not exercised by the new
journey; existing freight suite remains. Actual browser evidence at
568×320 English, 390×844 Japanese, 844×390 hiragana and 1200×850 Japanese,
all 185h and exactly seven suppers with the same final stock. First
concurrent attempts crashed/timed out under resource pressure; successful
runs use actual exposed visible hit targets and a keyboard-visible tile
control on PC if needed, not synthetic state writes or forced clicks.
Formal CI adds four independent resilience processes to the existing island
lifecycle shard while retaining previous tests. Physical devices, full
formal CI, main and public release are not part of local proof.
