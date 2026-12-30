# One Block — supply route planning (W123)

In an established island, the pier travel desk now displays a supply
planning card beside the ordinary destination choices. Compare all three
routes for wood, grain or stone; the pantry readout shows the real
supper and guesthouse provision target, actual provisions, how much grain
and wood are required for manual baking, and current material stock.
This is an aid to a player's choice, not an automatic production command.

The next trip's resource mix, real traversable cells, survey-adjusted
ticket fare, walking distance, collection time, reserved return and
remaining item capacity determine the maximum deliverable quantity and
the least time attaining it. The displayed hours cover ground movement,
collection and the return walk; outbound flight and boarding are extra
2 and 1 hours. The plan is advisory: the player may choose another route,
deactivate the plan, or deviate on the ground. At each actual position,
the next site can be selected, but the player must still walk there,
collect and board as usual. Planning itself changes neither time nor stock.
No new currency or goods are generated.

An optional priority is carried in the active expedition checkpoint.
Old active-trip saves without it remain valid, and the old unplanned
departure has no extra serialized field. Unknown saved priorities and
invalid departure priorities are rejected. The existing trip rules retain
their stock/capacity/return position and time conservation, no island
actions while away, no duplicate collection or repeat return.

## Independent verification

`SUPPLY_ROUTE=1 ONE_VIEW=1200 CHROMIUM_PATH=/path/to/chromium node scripts/test-frontier-one-block-guesthouse.mjs`
(and 390, 568, 844). The ordinary SchoolTrpgEntry title and independent
One Block save are used. A legal two-resident island is constructed from
the core by production transitions, then makes real tickets and walks to
the pier before the browser run. It is a prepared fixture, not a claim
that the full construction and pantry sequence were performed exclusively
through the UI.

The model compares all viable independent permutations for 432 conditions
(three regions, three objectives, 16 serial layouts, three storage limits),
including no storage room and shortest-time ties. It verifies actual
cargo quantities, no unreachable sites, reserved return, invalid priority
and remote departure rejection, no second trip during an expedition,
duplicate collection and early return rejection, no early stock credit,
and legacy active-trip validation. The browser switches objectives and
makes actual outbound excursions in two regions; verifies planning changes
nothing, fare/energy/clock/cargo and position, route choice, mid-flight
title restoration, exactly two gathering sites and safe return, final
title restoration. The same stock then pays for manual baking after a
communal supper; no item-specific provenance is claimed. The ordinary
adventure save remains byte-identical.

Mobile landscape/portrait and PC cases cover Japanese, English and
hiragana. The formal workflow extends the existing island-lifecycle
suite with independent new runs; no old tests are dropped. Real device
testing and public release follow the repository release path.

## Local results (2026-12-31)

All four browser viewports (568×320 English, 390×844 Japanese, 844×390
hiragana, 1200×850 Japanese) completed both real journeys. Grove wood
+7 from two sites with 12h ground travel/collection/return; coast grain
+7 from two sites with 16h ground travel/collection/return. Each trip
spent the displayed fare and 1 energy, included +2h outbound/+1h boarding,
and restored exactly twice (during and after travel). In each viewport
supper consumed 3 portions (12→9), one manual bake consumed wood 1 and
grain 2 and restored the pantry to 12. The final wood/grain counts were
246/52, derived from the prepared 240/47 stock plus excursions and bake.
No unexpected JS errors. The old 14-day island economy (568 English)
passed unchanged: 207 actions, 336h, 4 title restores, 14 suppers,
11 stays, 12 bakes, final pantry 0 and exact previous stock balances.
The standard asset converter proved 167 lossless source derivatives and
150 thumbnail variants. All evidence captures decode actual assets.
