---
id: VALLEY-WP07B-POND
title: Lily Pad Leap at Rainbow Pond
status: complete
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Owner preview accepted and combined release authorised 27 December; native WP18H remains separate.
mini_game_platform_impact: changed - pond-leap
test_impact_stage: reviewed
test_impact_scope: Existing launch and return contract, restart during flight, rotation, timing, scoring and mode limits
---

# WP07B.1 · Lily Pad Leap

Just Games, agent/mg-wp07b-pond. Independent preview based on 379aa182, 26 December 2026. [Portfolio and coordination](https://github.com/tametheboardgame/unicorn-valley/pull/434). Recheck integration base after #432. The three course definitions, assistance and scoring rules and their unit tests are carried forward from [the deferred #289 implementation](https://github.com/tametheboardgame/unicorn-valley/commit/15a6e77707db60671dcb1a69e2b16e670639b80b). Do not merge that older scene on top. No new scene, menu slot, persistence, fee or reward. Preserve the discovered rainbow reflection.

## Nine criteria and reproducible evidence

1. Current main via Title → Just Games → Lily Pad Leap → Play. Score a hit, press Restart about 120 ms into the hop and wait 740 ms. Before, the frog incorrectly landed on pad two in the new run (medium severity). An ordinary five-hit crossing and menu return worked. Now a single scene-owned flight is discarded synchronously at restart. A controlled-clock test checks a successful leap on both sides of the restart.
2. [Before and after](wp07b/pond-rounds.webp), read in pairs. Original restart defect and finish, fixed restart and Classic finish, Options and Practice, Rush loss and win. Compare with the [Arcade captures in the inventory](https://github.com/tametheboardgame/unicorn-valley/blob/7c94e23772f7fb416277ffa534b5ad91c914e49b/docs/work-packages/wp07b/entries.webp). Original painted water, layered leaves, a drawn frog, landing ring and high-contrast meter with a pointer. The water texture is local, loaded on demand. [Rotation samples](wp07b/pond-rotation.webp) include narrow phones and a portrait tablet.
3. Relaxed, Standard and Quick change width and sweep together. Change timing in Options without losing attempts. Mode or course selection clearly restarts. Shake out the easiest and hardest on touch before acceptance.
4. Three authored five-hop routes with their own targets, speeds and rhythms. Classic retains the original unlimited retries. Practice on Reed Weave gives ten attempts for a streak. Ripple Rush on Twinkle Trail tightens across eight hits, with a three-splash limit. Routes and modes can be mixed.
5. Repeated the original crossing, mid-flight restart, replay, loss and recovery from the normal menu on a local production build. Unit coverage includes seven viewports. Browser coverage lives in the existing MG-WP4 contract, including real input from Just Games and the Meadow. See PR for exact results. See accepted checkpoint for old-save and preview evidence. Current-main qualification is separate.
6. The next pad is ringed. Leap inside the marked box, with written instructions and splash feedback. Space/Enter leaps, P pauses, M/C/H cycle mode/course/timing while paused, R restarts, Escape returns. Touch uses labelled buttons. Rotation or loss of focus pauses the run. Reduced motion suppresses the moving arc and expanding splash.
7. Best streak lasts for this visit only. Retry is available immediately. No grinding or effect on Adventure.
8. Observed perfect Classic (5/5), Practice (7 hits in 10, best streak 3), Rush (three splashes then replay to 8 hits). Results report actual hits, splashes and streaks. No currency by design.
9. Launch and return use the existing session and caller. Touch tests check Meadow return, sandbox storage and restoration to the catalogue canvas size. No live saves involved.

## Accepted player checkpoint

On 26 December 2026 the owner confirmed playing and accepting the visuals and gameplay of [618b3d79](https://3e50d075.everhorn.pages.dev/) for final testing. No production authorisation. No physical tablet sign-off inferred. Subsequent changes here cover evidence and tests only.

Practice and Rush were played in the hosted build through loss, replay and an eight-hit win. Just Games returned without creating an Adventure slot. Added a touch test from a synthetic schema 12 save with sunset and the existing reflection discovery. It entered from the actual pond, checked the reflection and returned to the Meadow. After reload the player name, inventory and single discovery survived. The earlier draft targeted run timed out at 61/67, leaving qualification open.

Reviewed timing, rotation, cancellation of the owned flight at restart, free replay and caller isolation. Added a prior-save sunset test for discovery persistence and no duplicate award alongside the existing restart and caller tests. Local regression evidence uses Chromium and simulated touch. Verify current qualification, immutable smoke and release approval before integration.

Final local WebGL replay, 26 December. All five Pond journeys passed with the existing 45 s limits. The first run exposed a genuinely frame-dependent 850 ms test assumption. Check the visible marker against the original first-pad zone on a controlled clock, exercise both real successful leaps and retain every restart and landing assertion. Read live bounds and the interactive target together on rotation. A wider filter also selected four unrelated Arcade input journeys. Three passed and Tidepool Billiards exhausted 45 s. Track that separately under WP07B.2.

## Qualification base, 26 December 2026

Includes released Crystalarium #432 (371ca6a9) and the integrated WP07B plan #434 (d71e51fe). No further changes to this game since the accepted preview. Any subsequent main change requires renewed qualification before merge.

## Released · 28 December 2026

Owner acceptance and separate release authority were met on 27 December. This family shipped through [#442](https://github.com/tametheboardgame/unicorn-valley/pull/442) with exact candidate qualification and production smoke; the [central release ledger](VALLEY-WP07B-LEDGER.md#released--28-december-2026) records the combined result and test-only #445 follow-up. Earlier checkpoint gates are historical. Native device acceptance remains WP18H.
