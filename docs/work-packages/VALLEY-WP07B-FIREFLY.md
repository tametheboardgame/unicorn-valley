---
id: VALLEY-WP07B-FIREFLY
title: Firefly Lantern at Whispering Woods
status: complete
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Owner preview accepted and combined release authorised 27 December; native WP18H remains separate.
mini_game_platform_impact: changed - firefly-lantern
test_impact_stage: reviewed
test_impact_scope: Actual variant switching and retry, first unlock, touch and keyboard, scores, responsive panels, rotation and practice isolation
---

# WP07B.1 · Firefly Lantern

Just Games · agent/mg-wp07b-firefly from main 379aa182 on 26 December 2026. [Inventory and baseline #434](https://github.com/tametheboardgame/unicorn-valley/pull/434). Keep the catalogue’s existing three entrances, the Woods caller, the established unlock, the Wonderbook milestones and the score service. Only scene, local art, layout and test changes. No new persistence.

## Nine criteria and play evidence

1. Title → Just Games → Firefly Lantern. Finished each variant on 379aa182 using simulated touch at 1280 × 720. Normal 8/8, Multicolour 2/8 with three mistakes, Endless streak 5. On all three result screens, Choose game silently replayed the catalogue variant instead of giving a choice (high impact on accessibility). The initial variant now applies only at first entry. Retry keeps the selected challenge. Mode selection takes precedence when explicitly requested.
2. [Round comparisons](wp07b/firefly.webp). Read in pairs, starting with the old Normal result and the wrong destination, then the new art and actual mode selector, difficulty and decoy, Multicolour win and Endless result. Painted woodland loaded only for this activity, lantern, firefly wings, faces, star or cross symbols. [Arcade reference](https://github.com/tametheboardgame/unicorn-valley/blob/7c94e23772f7fb416277ffa534b5ad91c914e49b/docs/work-packages/wp07b/entries.webp). Small screens use stacked choices and the existing Arcade viewport budget.
3. Normal retains Gentle, Classic and Swift hit areas and lifetimes. Unsuccessful first Adventure runs can retry Gentle without bypassing the perfect-catch unlock. A fixed Catch button offers the equivalent of Space/Enter. A decoy press still counts against the three-mistake limit.
4. Preserve all three modes. Four positional patterns reflect or reverse the original clearings on replay and through Endless. The original sequence of valid lights and decoys and the existing scoring and maximum pressure stay unchanged.
5. Five focused local Chromium Canvas contracts passed, including the original launch and return, first unlock, selector bounds, startup and a new end-to-end test from Endless via Choose game to Swift, pause longer than the light lifetime, resume, catch and return. Seven unit viewport cases cover every route. Shared runner, performance limits and test assertions retained.
6. Catch a star, skip a cross. Instructions, shape, score and controls remain usable without colour or sound. Direct taps and the large Catch action are equivalent. Blur and rotation pause the timer. Reduced motion suppresses bobbing and flashes.
7. Existing 12 and 24 milestones remain. Practice retains the best Endless streak across mode changes for one visit, separate from the Adventure record. Retry costs nothing.
8. Observed eight lights on all three Normal difficulties. Tapping crosses produced a recoverable loss. Reading the rendered star and tapping that firefly while skipping crosses produced 8/8 with zero mistakes. Observed 24 in Endless and a clean finish on missing a light. Results show actual totals and new milestones only where awarded.
9. Practice returned to the catalogue without an Adventure save. The existing first-completion contract verified the unlock. The Woods test below covers entry, return and the old record. Verify re-entry at integration. Retain the caller’s original canvas size.

## Accepted player checkpoint

On 26 December 2026 the owner confirmed playing and accepting the visuals and gameplay of [c5ce2a11](https://6d8bd284.everhorn.pages.dev/) for final testing. No production authorisation. No physical tablet sign-off inferred. Subsequent changes here cover evidence and tests only.

Normal completed at 8/8 on Classic, Gentle and Swift using actual targets on the hosted preview, with a return to Just Games and no Adventure save. Added a touch test from a synthetic schema 12 save with an existing unlock and Endless best of 27. It entered through the Woods lantern, chose Endless, returned to the clearing and retained the record and exactly one unlock memory on reload.

Verified role of initial session variant versus an explicit choice, result transitions and cancellation of timers. Retained milestone service and scoring. Added Adventure return and preserved-record coverage alongside the first unlock and pause contracts. Local regression evidence uses Chromium and simulated touch. Verify current qualification, immutable smoke and release approval before integration.

## Qualification base, 26 December 2026

Includes released Crystalarium #432 (371ca6a9) and the integrated WP07B plan #434 (d71e51fe). No further changes to this game since the accepted preview. Any subsequent main change requires renewed qualification before merge.

## Released · 28 December 2026

Owner acceptance and separate release authority were met on 27 December. This family shipped through [#442](https://github.com/tametheboardgame/unicorn-valley/pull/442) with exact candidate qualification and production smoke; the [central release ledger](VALLEY-WP07B-LEDGER.md#released--28-december-2026) records the combined result and test-only #445 follow-up. Earlier checkpoint gates are historical. Native device acceptance remains WP18H.
