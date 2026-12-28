---
id: VALLEY-WP07B-RACING-CATALOGUE
title: Just Games catalogue spacing and Adventure racing access
status: complete
autonomy: amber
depends_on: [VALLEY-WP07B]
parallel_safe: true
human_gate: Owner preview acceptance and release authority received 28 December 2026; combined exact-head qualification required before merge.
mini_game_platform_impact: changed - platform
test_impact_stage: reviewed
test_impact_scope: Desktop pagination and details, compact scrolling/rotation and focus return, Cup grouping, Adventure-derived read-only eligibility, preview switch, shared launcher gate and sandbox race return.
---

# VALLEY-WP07B · Racing catalogue close-out

Follow-up requested on 28 December, after the integrated mini-game and racing release. Keep the existing catalogue ID, race scenes, course IDs, Cup event order, Adventure unlocks and save format. Do not start Story House or alter racing mechanics.

## Player-facing behaviour

- The main Just Games card reads **Racing**. Open it to see the unlocked Cups; choose a Cup to browse its races and riding trails. Return to the Cup chooser without leaving Just Games. Grand Final is its own group.
- Meadow's ordinary race practice unlocks when Nova has unlocked Sunrise Sprint (including returning records); Crystal after the existing Meadow qualification, Woods after the regional discovery and Beach after Skipper's route readiness. The Grand Final appears only with an actual completed Adventure final, even if it was fourth place, never merely because the Express invitation was issued.
- Nova's First Run remains in Adventure only as previously agreed. The Meadow group has three replayable entries; Crystal, Woods and Beach each have four. The existing finale is a separate replayable entry. No new minigame or race variant is introduced.
- With no save or no racing unlock, the Racing card explains how to open the Cups in Adventure. No hidden Play action or default race launch is provided. The shared launcher rechecks eligibility from a read-only save load; unlocking practice does not issue an Adventure quest, ticket, Shimmer or score.
- The desktop card grid now leaves a dedicated gap above the bottom pagination; detail controls and status space no longer touch adjacent rows. The compact touch menu uses a shrinkable, independently scrolling content area under its fixed header, preserving the safe-area and global controls, and returns focus to the selected Cup or game.

## Testing switch (default off)

For local development, local production-build testing or branch/immutable previews on either verified Pages project, append `?diagnostics=1&allRaces=1` to the preview URL. This explicit page-local switch exposes every existing racing practice event without changing an Adventure save. Remove it to test normal unlocks. Neither production root accepts the switch, even when the query parameters are present. No persistent preference or game-facing cheat control is added.

## Scope and evidence

The canonical Cup definitions and progression helpers supply group membership and eligibility. Just Games and its shared launcher use the same resolver; no new registry or progression system. The build groups existing racing progression modules with their already-shared valley progression dependencies to preserve the fixed chunk budget; all actual race scenes remain deferred as before.

Maintain the original sandbox race finish and restart coverage through the Cup navigation. Add unit coverage of absent/returning saves, actual Cup gates, qualified/ticketed versus completed fourth-place final, explicit preview host guard, catalogue integrity and direct launch rejection. Exercise the ordinary title-menu path, no-save locked catalogue, disposable-save unlocks, all groups in the test switch, Grand Final return, and rotating narrow/short layouts. Human visual acceptance and physical tablet replay remain separate. Record exact candidate and actual local/CI results on the PR; do not infer final approval from a draft preview.


## Combined acceptance and release review · 28 December 2026

David approved both follow-up previews and authorised code/documentation review, merge and deployment at 10:23 GMT. [Racing preview](https://6d36a1e9.everhorn.pages.dev/) and [all-races preview](https://6d36a1e9.everhorn.pages.dev/?diagnostics=1&allRaces=1) are exact source head `7ec667e4957210f37ebb4f7aa4baf79f01199a9b` (#449). The normal fresh catalogue has no Cup, Play action or Grand Final spoiler. The preview switch is unavailable on both production roots. A real Adventure finish in fourth place qualifies; mere invitation/ticket does not. No Adventure save writes or changes to Nova's Adventure-only tutorial. Both Pages previews passed; hosted desktop and compact touch layout spot checks confirmed spacing and focus. Local units 1,316/1,316, 13 relevant Chromium contracts and the final no-spoiler regression passed. Build budgets 112 chunks, 538.8 KiB startup, 31.4 KiB largest lazy; no changed threshold. [Draft CI 52268347150](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52268347150) passed static, units and build; serial selected-browser job was cancelled at its time limit after 102 passes of 234 selected, not an assertion failure. Do not repeat that oversized serial draft plan; use the protected full six-shard qualification of the combined candidate. Review preserved all original gameplay, timing, sandbox finish/return and no-save assertions while replacing flat race menu navigation with the new Cup routes. No new game or save fields. This package ships only when combined exact-head CI and immutable smoke pass; production evidence is recorded at the release checkpoint. Native tablet WP18H remains unverified.


## Released · 28 December 2026

Combined [#450](https://github.com/tametheboardgame/unicorn-valley/pull/450) at `125307e5872c1e9ee70083d2d7461b5631477048` is live on both hosts. Candidate `5c6d80f17ed26986bbde25ea30ca916d4083629d` passed [full qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52278368115) and [immutable smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52278368105); [production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52285715343) and [post-merge main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52285715525) passed. Updated ENG-WP1.2 whole-game smoke and Meadow rider spec to the new Cup route (five local cases passed); no gameplay or timeout changes. Native WP18H remains separate.
