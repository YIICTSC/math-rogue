# One Block — two-resident, two-region economy over fourteen days (W116)

## Scope and user-visible loop

Reuses shipped W114 kitchen-reserve duty, resident shifts, baked provisions,
collectable inn payments, shared supper/prepaid wages, cistern and henhouse.
Koharu bakes only when the food reserve is below five portions (player, both
reachable residents and two guesthouse portions). Sora keeps his independent
daily work slot for hosting a guest. A prior supper pays the next day's
resident wage, not the actual food or wood cost. Guests from the grove or
coast give their existing regional supplies only when the three-hour stay
finishes; the inn is closed before the resident's shift. The player can
deliberately decline new bookings to keep all three dinner portions, use
the existing water → hens → eggs → provisions path to supplement food, then
accept new guests again. This is a test of existing real choices, not new
passive production, an artificial minimum balance or a new save field.

## Reproduction

`ISLAND_ECONOMY=1 node scripts/test-frontier-one-block-guesthouse.mjs`

Optionally set `ONE_VIEW=1200|390|568|844`, `SHOTS=/path` and
`CHROMIUM_PATH=/path/to/chromium` for a local browser. Default checks
568×320 English, 390×844 Japanese, 844×390 Hiragana and 1200×850 Japanese.
This new branch of the test harness leaves all old guesthouse, orchard,
nursery, seed-contract and freight-pact modes intact. Add the new command to
the existing CI `island-lifecycle` shard (distinct from the older
`LONG_ISLAND=1` proof). Test JS is syntax-checked; no production TS or
assets change.

The test prepares a *legal starting fixture*: unchanged real one-block
transition engine from a true new single-tile state, actual gathering,
construction, two trips and trades, two separate furnished homes with
doors, both residents' invitations and bond, oven, canteen, inn, cistern,
henhouse, prior normal bakery sale and garden actions. It does not inject
resources, synthetic housing, visitor receipts, resident assignments or
dates. Preparation is model-driven and not a fresh-start touch playthrough.

After the fixture, all fourteen days are through the real
`SchoolTrpgEntry` title and One Block controls: ordinary click/tap,
actual saved-state polling, no direct state writes or action dispatch.
The test assigns Koharu using the visible UI, verifies absence of work on
stocked days, checks time and exact ingredient deductions, and shows a
guest receipt after its real due time with duplicate/early claim blocked.
A shared dinner requires all three portions, which are actually deducted.
A new inn booking prior to the work shift is disabled; dinners and stays
cannot be purchased twice per day. On shortage days the player voluntarily
refuses a guest to reserve dinner, and twice replenishes the supply via
the actual henhouse and oven.

At each of four title exits and re-entries the entire island save is
compared byte-equivalently as parsed JSON, including the in-flight first
guest and seventh-day dinner. The separate adventure save's raw string
remains unchanged. The final reconciliation requires all six finite stock
balances, baked and consumed provisions, grain labor fees, water, eggs,
guest payments and stay counts, two residents' individual work counters,
14 daily supper receipts, no additional core gathers or market-ledger
changes inside the measured window, and no JS exceptions.

## Limitations

This is a prepared-settlement 14-day *active browser UI* run; preparation
was legal core actions, not fourteen days of true fresh-start UI.
The guests arrive from two already discovered regions and their material
payments are used in the same shared economy; no additional outbound
expedition or season change occurs during the fourteen-day loop.
Separate existing longer fresh-start island proof, W112 normal-mode
two-week journey, W114 one-resident reserve model and older guesthouse
exact-receipt regressions remain necessary. Seasonal crossovers, additional
regions, multi-week player choices and actual physical mobile device testing
are separate acceptance work. This change does not assert that all 32
Frontier requirements are complete. Formal CI and publication are pending.
