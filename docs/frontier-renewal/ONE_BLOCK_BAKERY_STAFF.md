# Frontier: paid resident bakery shifts

The cooperative bakery can assign either resident to a repeating baking job after the first actual export. They must be settled, at bond 3+, and have an enclosed designated home with a traversable route to a real oven. Work happens only on active island actions advancing time into a work shift. The resident uses their existing single daily work slot, and all residents share a single staffed bakery batch per day. Other recurring job plans retain their old behavior and never automatically choose bakery work.

| Payment plan | Raw materials | Job payment | Net finished stock |
| --- | --- | --- | --- |
| Grain | Two grain, one wood | One additional grain | +3 |
| Provision | Two grain, one wood | One existing provision | +2 (three baked) |

A whole batch must fit in the 12-provision storage cap after payment. A missed shift, shortage, full storage, unavailable home or already-used slot does not consume inputs or record output. The ordinary shipment limit and packing-board charge remain unchanged. A v6 island retains its existing save structure; the optional staff ledger (day, count, resident) and explicit recurring plan persist independently of the ordinary adventure.

Run:
```sh
node scripts/test-frontier-one-block-bakery-staff.mjs
node scripts/test-frontier-one-block-bakery.mjs
node scripts/test-frontier-one-block-continuous.mjs
```
The new harness earns the house, real oven, trade license and shipment through original game actions, checks precise material/cap/fee/slot behavior, drives the actual menus and resumes the save before another shipment. Four viewport records use English, Japanese and hiragana. Screenshots in `views/one-block-bakery-staff-{plan,completed}-*.jpg` show real gameplay and the actual resident HUD.
