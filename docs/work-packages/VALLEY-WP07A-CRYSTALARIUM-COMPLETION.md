---
id: VALLEY-WP07A
title: Crystalarium C24 extended play and completion
status: in_progress
autonomy: amber
depends_on: [EH1B, R6.5-WP19H6.9C17, ENG-WP4]
parallel_safe: false
human_gate: native first-player and extended play, owner approval before H6.9D qualification
mini_game_platform_impact: changed - crystalarium
test_impact_stage: reviewed
test_impact_scope: Preserve cross-origin transfer assertions with single-frame readiness and live canvas bounds. Illustrated Brook Wash label and spoken confirmation, cancel/single refund, fresh touch mid-drag recovery, seeded legacy migration and illustrated world-opening return-button contrast. Existing rules, session isolation, world routes and saved progression are preserved; final H6.9D review is separate.
---

# VALLEY-WP07A · Crystalarium completion

Started 24 December 2026, owner-directed after the Everhorn address move. The
read-only audit can start on the released build while EH1B technical
qualification finishes; product implementation stays on a separate World
branch and must be refreshed against the qualified integration.

## Scope and baseline

- Canonical C24/H6.9D contract: [approved illustrated roadmap](R6.5-WP19H6.9C17-C24-CRYSTALARIUM-ILLUSTRATED-REDESIGN-ROADMAP.md#c24--extended-play-release-hardening-and-h69d-hand-off) and [issue #355](https://github.com/tametheboardgame/unicorn-valley/issues/355). C17–C23C shipped; do not rebuild the art, storage, guide, potion, 42-socket board or rules.
- Baseline main `57750c18038b23db245ec0029324a0b81ddbc375`, [all six browser shards and Merge Gate green](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51577098835). This is not extended device-play acceptance.
- Existing closed/unmerged [PR #357](https://github.com/tametheboardgame/unicorn-valley/pull/357) contained a visible Brook Wash confirmation repair. It is **not** integrated: current `CrystalariumIllustratedView.ts` always labels the action Brook Wash; the portrait view already uses `view.washArmed` to display Confirm wash. The controller still uses two taps and one-drop refund. Reproduce on current main, adapt the previously reviewed bounded correction, and strengthen the existing C20 regression now in `tests/play/mg-wp3-resonance-garden.spec.ts` (the suite was split during ENG-WP4). Do not resurrect the obsolete branch or cherry-pick unrelated changes.
- Canonical paths: `src/game/minigames/crystalarium/**`, existing game ID
  `crystalarium` and standard session/launcher. Both
  `h6.9c-crystalarium-full-game.spec.ts` and
  `mg-wp3-resonance-garden.spec.ts` are the current browser baseline. Separate normal Adventure, Just Games sandbox and non-saving visual previews.

## Ordered acceptance

1. Reproduce Brook Wash on released main; visible and spoken confirmation, cancel,
   confirm, one saved removal and one refund; no repeat refund or change to rule economy.
2. Re-run the existing unit and selected browser contracts. Fresh touchscreen Just
   Games, complete the first three orders from ordinary controls, reload mid-drag,
   reopen and resume. Check the current split suite for gaps; seeded tests are
   reported separately from genuine fresh starts.
3. Advanced replay with a disposable save: full board/storage, depleted/refill,
   competing orders, advanced wells, Harmony, Polish, Brook Wash, migration,
   pattern 50 and continued free play. Verify save versions and control recovery.
4. Verify the Adventure Grotto altar and Brook nursery entries and safe return,
   plus bidirectional isolation from the Just Games sandbox. No new game mode,
   artwork redesign, world expansion or reward rebalance.
5. Physical tablet: first five minutes unaided, ~15 minutes/three orders,
   ~45-minute advanced session; record orientation, help needed, outcomes and
   recovery; time windows guide observation, never impose a timer. Obtain
   David's approval of any repaired UI. Do not claim automated scenarios are
   child playtest evidence. H6.9D full exact-head qualification and separate
   merge/deploy approval follow.
6. Hand off to WP07B; reuse coverage rather than duplicate the Crystalarium review.

## WP07A implementation checkpoint · 24 December 2026

EH1B [PR #431](https://github.com/tametheboardgame/unicorn-valley/pull/431) passed exact-head [CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51589501202) and [new Everhorn immutable smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51589501190), and David explicitly approved merge/deployment at 13:38 GMT. Main merged as `379aa18283d65585b1aa90002140b35f774c10dd`. [Post-merge smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51596562220) passed on the exact Everhorn immutable build (Cloudflare check 159475196270; old-project check 159474906353 also successful). [Main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51596562337) is a separate qualification: five shards passed, the three initial shard-4 failures passed on retry, and a different hybrid race-controls preload timing test failed. Independent test-only [engineering draft #433](https://github.com/tametheboardgame/unicorn-valley/pull/433) passed local repeated and hosted selected checks; full qualification remains open. Native tablet save transfer remains unconfirmed. Keep the old production address as recovery.

C24 isolated local work on the preceding main `57750c18` reproduced the old unmerged #357 defect: the first Brook Wash tap armed confirmation but the illustrated button remained labelled Brook Wash. The bounded correction uses the existing `washArmed` state in the illustrated label and the shared spoken instruction. Existing controller, confirmation, cancellation, economy and save rules are unchanged. The existing C20 test now asserts visible/accessibility confirmation, cancellation with unchanged save, one confirmed removal/refund and no repeated credit.

- 100/100 Crystalarium unit contracts passed; C20 regression failed before and passed after the correction.
- Fresh 768×1024 browser touchscreen replay used the ordinary Just Games menu and live illustrated controls; no seeded state, no guide skip. First Hum, Double Echo, reload during held drag with exact state retained, Clearer Tone, leave/reopen and no Adventure writes all passed. The diagnostics-only illustrated presentation flag selects the same player UI while retaining test observations. This is automated touch, not child acceptance.
- A separately seeded 768×1024 advanced legacy v1 board at 30 patterns rejected growth on full board without rewriting the save. Harmony migrated to v4, retained all 30 pattern IDs and four original shelf pieces in the 12-slot chamber, Polish consumed the harmony, bright and bell wells worked, Brook Wash confirmed and credited exactly one drop, Storage and Leave/reopen preserved state. No Adventure writes.
- Eight existing representative browser scenarios passed: Grotto altar and Brook nursery save/return, final 320px Symphony and continued free play, two ordered/competing order scenarios, twelve-slot Storage, orientation rotation and free refill recovery. Total 11 focused browser cases, 100 units.
- Reapplied the three-file patch cleanly to current main `379aa18`. Full local npm validate passed all 1,246 unit tests, static/architecture/policy, production build and static smoke (537.5 KiB initial gzip, within 560 KiB). All three refreshed C20/C24 browser regressions passed. Draft [#432](https://github.com/tametheboardgame/unicorn-valley/pull/432) is the current World branch; Exact first draft preview [Everhorn](https://d1bd3a84.everhorn.pages.dev/) (Cloudflare check 159477248562, SHA `1e53946c7b8060a565ba8767f431b36474a5fba2`) returned identical HTML SHA-256 `d2a2b5b55b9a56d4843da42a1a626e7fb36643d1be4f4981da16382f1d375154` to the refreshed local build. David received this provisional preview; hosted focused CI and device review remain distinct gates. No duplicate Crystalarium implementation, asset or schema changes. No claim of native tablet playtesting or H6.9D acceptance.

- Hosted draft [CI 51597183157](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51597183157) passed static, unit and build checks. The selected mini-games browser job contained 183 tests, passed the first 117 without an assertion failure, then was cancelled at its 25-minute job timeout. Merge Gate correctly failed; this is not hosted qualification.
- Ran the identical selected files locally with installed Chromium 140 and a writable fontconfig cache using existing DejaVu/Liberation fonts. An initial missing-browser attempt and a subsequent invalid font-rendering attempt were setup failures (a minimal system-font heading reproduced zero-height text and then rendered at 28px with corrected configuration); no application CSS or tests were changed. With corrected setup, 182/183 tests passed in 44.9 minutes, including all Crystalarium, fresh/seeded C24 and visual-layout contracts. The final unrelated forward-trail multi-touch scenario failed when the live trail ended during the move back to centre; trace showed the earlier right-lane/Duck assertions and cancellation passed and the final result surface was visible. All three isolated repeats of that exact test passed with no code or assertion changes. These are local results, not a clean first-attempt 183/183 run or a green protected CI. The normal authoritative sharded qualification remains required.

Next: review the current Everhorn preview (Just Games → Crystalarium → Resonance garden). Check First Hum without assistance and the Brook Wash confirmation, then the remaining ~15/45-minute observation windows on tablet. Reconcile the current draft test evidence and obtain owner approval before H6.9D full qualification; production merge/deployment remains separate.


## Owner feedback · 26 December 2026

David reported Crystalarium looks good, except the Adventure opening-complete **Back to the Brook** button was difficult to read. The light success panel supplied its dark text colour to the dark button. The existing Echo's song world-entry browser journey reproduced the defect with computed `rgb(20, 47, 73)` text. Apply the established Skip guide palette to the return action, including hover and keyboard focus; cream on dark blue has 8.96:1 contrast and the reversed focus palette has 11.59:1. Browser-rendered 768px CSS fixture confirms the two palettes and 48px target. The existing end-to-end journey now asserts the normal and hovered colours and retains its original click, story, reward and save assertions. No activity rules, navigation logic or persistence changes. Final repaired-preview review and H6.9D qualification are distinct from the positive owner feedback on gameplay.

Local repaired journey passed all five new colour/min-height assertions, returned to Crystal Brook and entered the Grotto with the expected open flag, active quest and no premature chime. The full existing long journey subsequently reached its unchanged 90-second limit during the later walk around the Grotto pool (line 284); do not claim a clean whole-journey pass. Retain its existing timeout and assertions and qualify on hosted CI. The local production build and changed-file formatting/lint completed (existing CSS lint warnings only).


## Final review and release authorisation · 26 December 2026

David approved the corrected [immutable Everhorn preview](https://5da9aaad.everhorn.pages.dev/) (exact gameplay head `551a4c1e49a4b0d71778d4ca0754b66e1fa53723`) at 11:44 GMT and explicitly requested merge and deployment. The visual/functional owner gate for the bounded repair is accepted. No claim is made that the separate 5/15/45-minute native tablet observations, native address migration or broader integrated Adventure replay have taken place; carry those observations into WP18H and retain the existing device and save gates before section sign-off. The user approved release of these repairs, conditional on the full technical gate. This is not an expansion of the activity or waiver of automated coverage.

Reviewed the cumulative seven-file diff: the two wash-label/message edits and shared return-button palette are the only runtime changes. Both modified browser contracts retain all original assertions and add coverage; no rule, persistence, registration, rewards, assets or cross-stream files changed. No overlap with other open PR file inventories. Main was still `379aa18283d65585b1aa90002140b35f774c10dd`. Earlier local and published draft evidence stands as recorded above. [Draft CI 51940035509](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51940035509) passed static, unit and build checks; its unsharded selected browser job was cancelled at the unchanged 25-minute limit after 81 successful cases, so this is not a green Merge Gate. Run the existing authoritative six-shard Chromium and compatibility qualification rather than rerun the bounded draft selection; preserve all assertions and required checks. Full qualification, exact live-main Merge Gate and production smoke must pass before claiming release, then reconcile merge evidence and pass the remaining catalogue work to WP07B.

## Qualification repair · 26 December 2026

At bc28783 the [first transfer job](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51943214372/job/160598919209), [failed-job retry](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51943214372/job/160611517284) and an [independent docs-only run on the same base](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51946674741/job/160610099761) all exhausted 45 seconds in the same post-reload canvas bounds lookup. The imported Comet profile and Beach location had already been checked. Shard six recovered independently on retry. Do not keep retrying the failing transfer contract unchanged.

The only added implementation path since owner acceptance is a spec-local helper in tests/play/r6-wp6.14-settings-pause-accessibility.spec.ts. It observes the active scene, visible interactive target, diagnostics dimensions and live canvas bounds in one browser frame before each real mouse click, instead of separate cross-process polling, snapshot, locator and coordinate reads. No changes to runtime, production code, runner configuration, storage or file APIs. Reviewed all assertions, controls and the original 45-second budget. The two actual origins, download, preview, cancellation with an empty destination, import, reload, profile and replacement prompt are retained. A local original WebGL run reproduced the bounds timeout. The revised journey passed in 40.0 seconds on local Chromium WebGL. Retain the human acceptance of the identical gameplay and repeat full CI and immutable smoke on the resulting head before any merge.


## Held-crystal artwork follow-up · 28 December 2026

Eleanor reported that a crystal changes to the old art while carried. The illustrated board and Storage Chamber both render the approved C17 family/tier WebP asset, but the shared DOM `CrystalariumPointerDrag` was constructing the legacy faceted SVG for every presentation. The illustrated view now supplies the exact same sprite factory to the pointer ghost; the classic diagnostic portrait view retains its original SVG renderer. The ghost keeps its existing pointer-transparent size, placement and cleanup. This changes only presentation, not drop validity, tutorial progression, Storage, wash, rewards or saves. Existing C21 board-to-Storage and C19 Storage rearrangement browser journeys now assert the carried image matches its source, is actually loaded, contains no legacy SVG, and disappears on release; all original rule and persistence assertions remain. David accepted both previews and authorised the combined release on 28 December at 10:23 GMT. On production, a simulated 800 × 1280 tablet touch drag reproduced the SVG ghost. On exact source head `ef11688b60715417b7d53d6bc32d557f5e8f229c` (#448), the [ordinary preview](https://287af7bc.everhorn.pages.dev/) passed board-to-Storage and Storage-to-Storage touch drag, matching loaded source WebP sprites and removing the ghost on release, with no Adventure save. [Draft CI 52265895765](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52265895765) passed static, build and targeted browser smoke. Full combined qualification and immutable smoke remain mandatory before merge; physical tablet acceptance is separate.
