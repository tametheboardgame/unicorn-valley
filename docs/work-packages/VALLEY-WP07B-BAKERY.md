---
id: VALLEY-WP07B-BAKERY
title: Maple’s Wobbly Cake
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Grouped preview accepted on 26 December 2026. Production authorisation still required.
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

On 26 December 2026 the owner confirmed playing and accepting the visuals and gameplay of [e4c0bc5e](https://0eaa5061.everhorn.pages.dev/) for final testing. No production authorisation. No physical tablet sign-off inferred. Subsequent changes here cover evidence and tests only.

Guided and Expert finished on the hosted preview through ordinary inputs, including a second free bake, rotation and return. The added paid-cancellation regression starts from a version 2 save. It confirms the 2 → 1 → 2 balance after confirming a repeat bake and leaving at the flour stage. Reload keeps exactly two. The existing Maple, repeat, sale and portrait journeys and new icing test remain in force. Keep this branch as sole owner of the WP14 repeatable-activities test until integration.

The repeatable Adventure debit and refund, first quest completion, sale settlement and free practice remain separate. Reviewed input lifetime, recipe data and real stack and icing scores. Added regression for incomplete paid cancellation across reload. Local regression evidence uses Chromium and simulated touch. Verify current qualification, immutable smoke and release approval before integration.

## Qualification base, 26 December 2026

Includes released Crystalarium #432 (371ca6a9) and the integrated WP07B plan #434 (d71e51fe). No further changes to this game since the accepted preview. Any subsequent main change requires renewed qualification before merge.
