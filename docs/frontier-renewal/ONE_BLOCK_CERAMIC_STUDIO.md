# Frontier wave 20: Ceramic studio and sealed pantry

After a cooked community supper has paid for a resident's actual next-day labor, the 24-platform island can build a one-tile ceramic studio. Cost: four boards, five stone, two wood. Uses the existing original quarter-view potter's wheel; placement may not block paths or doors. The optional cumulative redeemed-fee count keeps this earned gate permanently available after later dinner replaces the previous guest list. Existing v6 saves infer the last witnessed redeemed fee without changing any material balance.

- **One firing start per island day:** spend two soil, one stone and one wood, advance one hour, then wait until three hours from start. Only physical collection at the studio grants two completed jars. Storage holds eight jars. A pending batch and its exact materials/ready time persist across reload.
- **Sealed pantry:** bring four completed jars and two boards to the community kitchen, spend two hours to install. Permanently raises provision capacity from 12 to 18. This is not extra food, a waived ingredient, an extra job or a free wage. Both manual and resident baking obey the new capacity, and all prior saves/recipes retain the old limit until upgraded.
- **Repeat business after installation:** ship two finished jars and one packing board at the pier, once daily across all known regions. Grove pays 4 wood + 1 grain, coast pays 3 grain + 2 seeds, alpine pays 5 stone + 1 wood. The complete payout must fit. The ceramics ledger is independent of bakery and all existing regional offers; no goods are gained from expired/uncollected processes or duplicated shipments.

The new save uses exact accounting: made jars = 2 × collected production batches = current stock + 2 × ceramic shipments + 4 if pantry installed. Invalid counters, unknown destination, capacity and duplicate facilities are rejected.

Verification:
```sh
node scripts/test-frontier-one-block-ceramics.mjs
node scripts/test-frontier-one-block-canteen.mjs
node scripts/test-frontier-one-block-bakery-staff.mjs
```
The proof earns the earlier bakery shipment, staffed batch, real kitchen, supper, redeemed job, expanded island and actual materials; plays physical construction, firing, reload, collection, pantry install and export through the menus in three locales/four viewports. Model tests additionally exercise maximum capacity, paid resident baking after expansion, preserved daily limits, full payout rejection, recipe and packing shortages, real site requirements and malformed history.
