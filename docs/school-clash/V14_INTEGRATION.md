# v14 integration receipt

The production files are integrated directly into exact v13 runtime from commit 8d6d20794c55f7b79b51c077664c45431227282e. No Python integration scripts are required in the product build. Preserve v13's 30 original pair illustrations, 120 dedicated voice clips, all 6 character walk atlases and existing support files. The candidate manifest records old v13 blob and new blob/SHA256 for each changed path.

The RPG map opens on the chapter introduction. It saves only the main run at valid boundaries, never the transient side encounter. After a genuine side fight, settle exactly once and restore main story state; the same RPG account accompanies both. Winning an actual v13 solo rival advances the RPG chapter, awards XP and unlocks reachable districts. A loss or draw does not. Original pair OP/ED and v13 genuine standalone solo rivals remain intact. RPG build affects belt-scroll battles and side fights; solo rival health remains v13's separate fair-match health. Old saves with no RPG state continue legacy stats and UI.

## Deterministic tests
Run:
    node scripts/test-school-clash-rpg.mjs
    node --experimental-strip-types scripts/test-school-clash-rpg-engine.mjs
    node --experimental-strip-types scripts/test-school-clash-rpg-actions.mjs
    node --experimental-strip-types scripts/test-school-clash-rpg-systems.mjs
    node --experimental-strip-types scripts/test-school-clash-rpg-full-campaign.mjs
    node --experimental-strip-types scripts/test-school-clash-rival-campaign.mjs

## Actual browser
Launch the normal app in a local development environment with VITE_ENABLE_DEBUG_FEATURES=true (the game must remain debug-only). Set CLASH_QA_BASE to the dev URL and CHROMIUM_PATH if needed. Use test-school-clash-rpg-browser.mjs for actual RPG interactions in Japanese, Hiragana, English on PC/portrait/landscape. Existing story/rogue browser suites use the real map navigation helper for new runs and preserve Start for older saves. Tests require v13 original art and audio files present, not just source. Public test requires confirmed published SHA; no public release claimed by local tests.

The Vite cache override used to bypass the shared-disk ENOSPC was strictly local and is excluded from the production patch. Test receipts distinguish actual rendered playing from isolated model validation; no fake victory or art placeholder used to claim publication.

## Model coverage
Independent model 14,658 assertions, 60 campaigns, 100 paired seed simulations, 414 encounter events. Full game engine with RPG enabled completes all 30 ordered pairs in both modes, 60 campaigns, 600 checkpoint matches, 180 real solo CPU victories, 30 loss/retry deductions. Previous v13 legacy path also completes. All 15 arts actual effect/cost/expiry, 19 equipment, 10 items, 6 props, 7 opponents, 12 quest branches, 45 restore cases, all 9 resident conversations and relationship shop discounts tested. Charge/recovery dodge/jump turn/held-prop restriction/projectile/chain attacks are tested with actual deterministic combat ticks.

r5 adds the district-chapter backdrop mapping for side bouts and the real checkpoint return-trip browser regression. The CI runs test-school-clash-rpg-travel-browser.mjs after the full actual rogue campaign has produced its genuine second-rival settled checkpoint. It resumes that exact save and proves express travel to an earlier district, sunset side-battle canvas, a real victory, and restore/save of the suspended third chapter. Normal PC classic and rogue both completed full campaigns on r4; r5 changed only side-bout backdrop selection and verified all nine district mapping cases and the genuine resumed return trip. Exact r5 deterministic suites and TypeScript all pass.
