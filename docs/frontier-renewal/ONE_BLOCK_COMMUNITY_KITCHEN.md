# Frontier wave 19: Community kitchen and resident supper

Once the cooperative bakery has shipped an order and completed a paid resident batch, expand to 22 platforms and build a community kitchen in a walkable neighboring empty tile. Cost: 4 boards, 3 stone, 3 wood. Uses the original one-tile cooking pot visual already in the asset registry. Building cannot break the island's connected paths or encumber a door.

**Evening, 17:00–20:59:** stand at the kitchen and serve the player plus every settled resident who can reach the kitchen from their completed home. Each requires exactly one existing provision. A dinner restores player energy, raises each guest's bond by one (up to 5), and pays each of those resident's fee for their **next island day**. One dinner per day.

| Resident next-day work | Without supper | Prepaid by a prior supper |
| --- | --- | --- |
| Grain-fee bake | 2 grain + 1 wood + 1 grain fee | 2 grain + 1 wood |
| Provision-fee bake | 2 grain + 1 wood + 1 existing provision | 2 grain + 1 wood |
| Other commissions | Original ingredients and fee | Original ingredients |

No extra work action, wages, supplies or hands-off rewards are granted. The dinner portion is deducted when served and counted only once; the next-day resident work uses the regular daily slot, regardless of whether the current plan usually pays grain or provisions. No waiver of recipe ingredients, stock limits or home/work-time checks. A missed or unclaimed voucher expires after its one eligible day. The meal has no effect from the ground/travel or a defense. The optional v6 kitchen record stores construction, meal count, shared portions, latest guest list and redeemed fees; previous saves remain unmodified.

Proof:
```sh
node scripts/test-frontier-one-block-canteen.mjs
node scripts/test-frontier-one-block-bakery-staff.mjs
node scripts/test-frontier-one-block-bakery.mjs
```
The test earns a real bakery license, shipment, paid employee batch, and 22-platform settlement. Four real viewports build the kitchen, serve actual food, exit/reload, then use tomorrow's stipend on an actual commissioned bake. Model negatives cover prerequisites, building materials, guests, physical access, evening/daily limits, ingredients, cap, duplicated jobs and save integrity. The three game states are captured at each viewport in `views/one-block-canteen-{kitchen,meal,voucher}-*.jpg`.
