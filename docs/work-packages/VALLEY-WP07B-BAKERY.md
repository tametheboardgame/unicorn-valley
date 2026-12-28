---
id: VALLEY-WP07B-BAKERY
title: Maple’s Wobbly Cake
status: complete
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Owner preview accepted and combined release authorised 27 December; native WP18H remains separate.
mini_game_platform_impact: changed - wobbly-cake
test_impact_stage: reviewed
test_impact_scope: Three recipes, precision gestures, icing skip, Maple quest, repeat charge and refund, portrait companion and free practice replay
---

# WP07B.1 · Wobbly Cake

Just Games · agent/mg-wp07b-bakery, from main 379aa182 on 26 December 2026. [Inventory and coordination #434](https://github.com/tametheboardgame/unicorn-valley/pull/434). The companion branch owns only the baking scene, its art and rules, and the WP14 repeatable activities test. Retain the existing recipe, outcome, inventory, judgement and economy services. No new world placement or paid route.

## Nine criteria

1. Baseline via Title → Just Games → Wobbly Cake. Baked Moonflower, berry dots, ribbon, completed the score screen and returned. Medium defect reproduced on another bake by tapping the far right at the start of icing. One tap immediately unlocked toppings. Low visual defects included suspended sponge layers and a floating bow. Results duplicated the exit with no retry. [First pair in the evidence sheet](wp07b/bakery.webp).
2. Replaced the plain panel and recipe emoji with a painted worktop, illustrated cards and a shared cake drawing for tray, layers, topping and result. Preserve the actual offsets. The chosen finish now covers the cake. Recipe, stack, short and long guides, and two finishes appear below the baseline in the sheet. Compare with the [Arcade reference](https://github.com/tametheboardgame/unicorn-valley/blob/7c94e23772f7fb416277ffa534b5ad91c914e49b/docs/work-packages/wp07b/entries.webp).
3. Guided has a slower pour, tap assistance, one stir, a wider stacking window and three bends. Classic retains two turns, original targets and five bends. Expert uses three turns, closer placement and seven bends. No added fee or reward multiplier. A player can change level on each bake without losing discoveries.
4. Keep three recipes with their original measurements, three toppings and three finishes. Practice now supports consecutive bakes. No mandatory collection. Full local plays include Moonflower Classic, Sunshine Guided, Rainbow Expert and a separate precise Expert tracing run.
5. Local validation passed (1,251 unit tests, typecheck, policy, build, budget, static smoke). Six existing Chromium Canvas journeys passed including Maple’s first cake, repeat and affordability, portrait, cancelled sale and one settled sale across reload. The additional Expert browser test passed, rejecting an end tap and tracing with a lift, followed by free replay and exit.
6. Numerical recipe targets on both surfaces, a pointer marking the fill goal, an icing bead and guided steps, including touch. Actual traced icing accepts short movements and resumes after lifting. Both new extremes were played using simulated touch, including stirring and three drags. Reduced motion suppresses the result wobble and flash.
7. Optional visit-only best and station-specific coaching. Replays keep the best and selected challenge, reset the score and cake, and never persist these extras.
8. The same four component scores feed Cinnamon’s unchanged judgement and a new breakdown with the weakest technique called out. Original payouts and recipe discoveries are unchanged. No points for selecting decorations.
9. Direct Bake again exists only in sandbox practice. Quest and paid bakes still return to the Bakery, keeping confirmation and incomplete-run refund boundaries intact. The return is guarded against duplicate input. Touch play ended with no Adventure save.

## Accepted player checkpoint

On 26 December 2026 the owner confirmed playing and accepting the visuals and gameplay of [e4c0bc5e](https://0eaa5061.everhorn.pages.dev/) for final testing. No production authorisation. No physical tablet sign-off inferred. Initial qualification covered evidence and tests after acceptance. See the subsequent interruption fix below.

Guided and Expert finished on the hosted preview through ordinary inputs, including a second free bake, rotation and return. The added paid-cancellation regression starts from a version 2 save. It confirms the 2 → 1 → 2 balance after confirming a repeat bake and leaving at the flour stage. Reload keeps exactly two. The existing Maple, repeat, sale and portrait journeys and new icing test remain in force. Keep this branch as sole owner of the WP14 repeatable-activities test until integration.

The repeatable Adventure debit and refund, first quest completion, sale settlement and free practice remain separate. Reviewed input lifetime, recipe data and real stack and icing scores. Added regression for incomplete paid cancellation across reload. Local regression evidence uses Chromium and simulated touch. Verify current qualification, immutable smoke and release approval before integration.

## Qualification base, 26 December 2026

Includes released Crystalarium #432 (371ca6a9) and the integrated WP07B plan #434 (d71e51fe). There were no further gameplay changes at this checkpoint. Any subsequent main change requires renewed qualification before merge.

## Interruption check, 27 December 2026

On a disposable version 2 Adventure with Maple complete and two Shimmers, pay to bake again and open Sunshine. Reload the page while measuring flour, without cancelling. On a824f9a58 and the local nine-branch combination the balance was one on return to Title. The cake could no longer be finished. Normal cancellation correctly returned two.

Use the existing one-Shimmer cancellation refund when the browser discards a paid bake on pagehide. A cached page can still resume, so it keeps its payment. Match the Adventure creation time before refunding. Never create a missing Adventure or credit a replacement profile. Remove the listener at scene shutdown and clear the charge on settlement or refund. There is no save format, cost, reward, art or control change. This does not promise recovery from a process kill without a browser event or a failed storage device.

The new reload case failed before the fix with one instead of two. It passed after the fix, including a simulated cached page, a real reload at the flour stage and a second reload. Records and discoveries stayed unchanged. The first replacement-profile fixture changed the primary alone and the authoritative checkpoint correctly restored the original profile. Updated both records and asserted the replacement identity on return. The three focused cancellation, reload and replacement tests passed together. The other seven checks passed for Cinnamon sales, a finished repeat bake with no extra refund, insufficient funds, Expert practice, portrait controls and the Maple quest. Full local validation passed with 1,251 units. Requalify this head before integration. The prior a824f9a58 result covers only the earlier candidate.

## Released · 28 December 2026

Owner acceptance and separate release authority were met on 27 December. This family shipped through [#442](https://github.com/tametheboardgame/unicorn-valley/pull/442) with exact candidate qualification and production smoke; the [central release ledger](VALLEY-WP07B-LEDGER.md#released--28-december-2026) records the combined result and test-only #445 follow-up. Earlier checkpoint gates are historical. Native device acceptance remains WP18H.
