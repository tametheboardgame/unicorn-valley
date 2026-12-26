---
id: VALLEY-WP07B-POND
title: Lily Pad Leap at Rainbow Pond
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Grouped WP07B.1 play and visual review, then separate integration and release approval
mini_game_platform_impact: changed - pond-leap
test_impact_stage: provisional
test_impact_scope: Existing launch and return contract, restart during flight, rotation, timing, scoring and mode limits
---

# WP07B.1 · Lily Pad Leap

Just Games, agent/mg-wp07b-pond. Independent preview based on 379aa182, 26 December 2026. [Portfolio and coordination](https://github.com/tametheboardgame/unicorn-valley/pull/434). Recheck integration base after #432. The three course definitions, assistance and scoring rules and their unit tests are carried forward from [the deferred #289 implementation](https://github.com/tametheboardgame/unicorn-valley/commit/15a6e77707db60671dcb1a69e2b16e670639b80b). Do not merge that older scene on top. No new scene, menu slot, persistence, fee or reward. Preserve the discovered rainbow reflection.

## Nine criteria and reproducible evidence

1. Current main via Title → Just Games → Lily Pad Leap → Play. Score a hit, press Restart about 120 ms into the hop and wait 740 ms. Before, the frog incorrectly landed on pad two in the new run (medium severity). An ordinary five-hit crossing and menu return worked. Now a single scene-owned flight is discarded synchronously at restart. A controlled-clock test checks a successful leap on both sides of the restart.
2. [Before and after](wp07b/pond-rounds.webp), read in pairs. Original restart defect and finish, fixed restart and Classic finish, Options and Practice, Rush loss and win. Compare with the [Arcade captures in the inventory](https://github.com/tametheboardgame/unicorn-valley/blob/7c94e23772f7fb416277ffa534b5ad91c914e49b/docs/work-packages/wp07b/entries.webp). Original painted water, layered leaves, a drawn frog, landing ring and high-contrast meter with a pointer. The water texture is local, loaded on demand. [Rotation samples](wp07b/pond-rotation.webp) include narrow phones and a portrait tablet.
3. Relaxed, Standard and Quick change width and sweep together. Change timing in Options without losing attempts. Mode or course selection clearly restarts. Shake out the easiest and hardest on touch before acceptance.
4. Three authored five-hop routes with their own targets, speeds and rhythms. Classic retains the original unlimited retries. Practice on Reed Weave gives ten attempts for a streak. Ripple Rush on Twinkle Trail tightens across eight hits, with a three-splash limit. Routes and modes can be mixed.
5. Repeated the original crossing, mid-flight restart, replay, loss and recovery from the normal menu on a local production build. Unit coverage includes seven viewports. Browser coverage lives in the existing MG-WP4 contract, including real input from Just Games and the Meadow. See PR for exact results. Still require legacy save replay, actual preview review and current-main qualification.
6. The next pad is ringed. Leap inside the marked box, with written instructions and splash feedback. Space/Enter leaps, P pauses, M/C/H cycle mode/course/timing while paused, R restarts, Escape returns. Touch uses labelled buttons. Rotation or loss of focus pauses the run. Reduced motion suppresses the moving arc and expanding splash.
7. Best streak lasts for this visit only. Retry is available immediately. No grinding or effect on Adventure.
8. Observed perfect Classic (5/5), Practice (7 hits in 10, best streak 3), Rush (three splashes then replay to 8 hits). Results report actual hits, splashes and streaks. No currency by design.
9. Launch and return use the existing session and caller. Touch tests check Meadow return, sandbox storage and restoration to the catalogue canvas size. No live saves involved.

Local Chromium, simulated touch and mouse/keyboard observations only. No human acceptance, physical tablet sign-off or production release claimed. Group with Bakery and Firefly for player review. Keep the Just Games inventory and stream checkpoint in #434 until coordinated integration.
