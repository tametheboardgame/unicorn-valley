---
id: ENG-WP4
title: Test duration and shared game controls
status: complete
autonomy: green
depends_on: [VALLEY-WP06C]
parallel_safe: false
human_gate: none
mini_game_platform_impact: changed - platform
test_impact_stage: reviewed
test_impact_scope: Retain static six and verify cold travel, input, layout, golf receipts and engine loading
---

# ENG-WP4 · Engineering release record

15 December 2026. Implementation and experiment evaluation complete for this candidate. Final qualification, production and physical acceptance are separate. See the [review and rollback guide](../engineering/ENG-WP4-REVIEW.md), [control audit](../engineering/ENG-WP4-CONTROL-AUDIT.md) and [timing evidence](https://github.com/tametheboardgame/unicorn-valley/issues/320#issuecomment-7722148013).

- Base #395 fixes weather input. #397 changes Phaser 4.2.1 recovery timing without changing movement speeds. The Pier Puck regression follows the moved Arcade journey.
- #394, #398, #400 and #401 cover Grand Final clearance, golf shutdown and capture loss, shared button behaviour and catalogue focus. #402 protects paid turns. #403 uses the Arcade distribution with one engine instance.
- Keep the #391 file organisation and original static-six policy. The latency target remains unmet. Keep #399 opt-in and exclude #396 from the release. The only hosted dedicated-worker comparison required a retry. No adoption decision or clean timing series is implied.
- Record the final merge, main CI and deployed smoke at the next checkpoint. Physical touch, Safari audio and the Story House decision remain open. Do not advance the content roadmap here.

## Historical measurement and six-shard experiments

14 December 2026. [Roadmap #390](https://github.com/tametheboardgame/unicorn-valley/pull/390), [health record #320](https://github.com/tametheboardgame/unicorn-valley/issues/320). Draft against main 7b07d511. Reconcile the integration record with #384 before finalisation. This slice changes test organisation only. UI and gameplay work will have separate review.

## Baseline

Use the first and last timestamp in each successful job log. Gate spans Verification plan start to Merge Gate end. Job totals approximate runner-minutes including setup and reporting, excluding skipped, failed or superseded jobs and deployment workflows. Queue time before the plan is unknown. Exclude mixed-attempt runs with large gaps between shards. Compare PRs separately from pushes. These are five available single-wave green PRs across evolving inventories, not five repeats of one build.

Each entry gives gate minutes, summed job minutes, Chromium jobs 1–6 and Tier 4 in minutes.

- [49289602840](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49289602840) · 41.4 / 176 / 39.8, 14.1, 21.4, 26.8, 18.1, 32 / 14.0
- [49230905170](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49230905170) · 33.1 / 143 / 19.5, 14, 15.8, 27.7, 14.1, 31.6 / 12.3
- [48796351551](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48796351551) · 33 / 154 / 31.4, 13, 14.8, 30.2, 23.9, 22 / 11.1
- [48626847355](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48626847355) · 26.3 / 133 / 18.6, 13.2, 15.4, 24.1, 18, 20 / 13.8
- [48131750119](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48131750119) · 27.4 / 139 / 25.5, 15.8, 15.2, 23.7, 17.5, 17.4 / 13.5

Median gate 33.0 minutes, slowest shard 31.4, total 143, Tier 4 13.5. Target 26.4 minutes to gate and median slowest job below 30 without higher cost or exclusions. Do not claim a saving until five comparable new runs. On main, 49297526580 took 44.0 to gate (42.4 slowest job) and 49240437390 took 33.2 (31.6 slowest).

Of the ten merged PR heads sampled (#370–372, #374, #376–377, #383, #385–386 and #389), five show widely separated shard starts (#371, #372, #374, #376, #385). This flags possible retries, not a verified attempt count. Resolve attempt history separately. An additional CI run 49297953360 on the golf head timed out at the final Pier Puck return and closed the WebKit desktop page during WP18G. Keep both under observation. The successful release and main runs remain separate evidence.

## What moved

- Crystalarium retains full entry, progression, world return and artwork coverage. Move the contiguous block starting with C22A through mobile potion recovery (33 cases) to mg-wp3-resonance-garden. Both use the same fresh-storage helper. Keep actual clicks, guide logic, saves, browser contexts and all timing budgets.
- Move the entire six-case Starlight Arcade touch group from Beach to r6.5-wp19-starlight-arcade. Retain the paid tour, receipts, restart, prize redemption, Luma, golf and touch coverage. Beach and Arcade share the same camera and movement helpers. Keep racing selection and add activities/economy ownership.
- No scheduler, browser matrix, production, retry, timeout or assertion change. Do not alter the inventory baseline to hide new debt. Revert both moves, helpers and selection entries together if evidence regresses.

## Verification

Run Playwright with --list --reporter=list on the base, then on each candidate --shard=1/6 through 6/6. Remove source line and column, map only the two new filenames back to their originals and compare multisets of file plus full title path. The baseline 545 unique cases across 112 files exactly match 545 across 114 files (92, 91, 95, 89, 88, 90). Three desktop skips in the release are the mobile-touch-only portrait layout, creator and exploration cases. Compatibility configuration is unchanged.

Replay by joining each passing case in the two #389 logs to that inventory and summing the displayed test times in its new shard. All 542 passed cases matched in each run. PR estimate 27.9, 23.9, 20.5, 25.8, 23.0, 24.8 minutes versus 39.1 slowest. Main estimate 27.3, 24.1, 15.3, 34.6, 30.2, 33.4 versus 41.7 slowest. Display rounding, machine variance, job setup and file overhead limit these estimates. Shard 4 warrants further measurement. Balancing alone does not cut total work.

All 106 verification policy checks passed. Inventory has zero hard errors and unchanged legacy debt (81 browser and 20 unit). Local Chromium 131 passed board entry, lesson cue, potion refund, golf payment/return, Pier Puck, Café wall and finalist Continue. Require pinned browser qualification, coverage reconciliation, performance comparison and normal Merge Gate before acceptance. Next measure repeated boot costs separately from input and animation. Keep the entire fresh-entry route protected.

## Second experiment, 14 December 2026

The first split on [#391](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49318176710) passed all six shards and compatibility, but took 37.1 minutes to gate and 158.3 approximate runner-minutes. Shard 4 took 35.2 minutes, including 493 seconds of regional race cases. Shard 6 took 32.9 minutes, including 884 seconds in the remaining Beach file. This single run missed the target.

The [#392 qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49358726977) passed in 34.3 minutes with 150.5 approximate runner-minutes. The pilot merged at 452c7622dbf5bee0f252723e0f254dee08d0290d. [Deployment smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49369257147) passed. Track [main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49369257059) separately. This is a pilot handoff, not completion of the wider controls audit.

Keep the original two mappings above. Map cup-race-expansion back to r6.5-wp12-race-expansion (identical file), and progression-grand-final back to r6.5-wp9-starlight-beach-core. The latter separates Express travel, Championship Village and Grand Final from the Beach. Concatenating the non-import statements of Beach and Grand Final reproduces the original source in order. Racing and mini-game ownership follow the files. The scheduler is unchanged.

The six discovery lists contain 99, 85, 118, 64, 89 and 91 cases. After mapping, their combined multiset equals all 546 cases on merged main. The extra case since the first experiment is the separate Grotto Glow failed-write journey introduced by #392. The aim is to balance time rather than case counts.

Replaying displayed passing durations on this inventory gives these estimates in minutes, excluding setup and reporting.

- #391, all 542 passing identities matched. The shard estimates are 23.9, 16.1, 22.5, 22.7, 20.3 and 28.0. This older sample lacks the separate Grotto case.
- #392, all 543 passing identities matched. The estimates are 22.9, 19.4, 18.1, 18.6, 22.5 and 23.0.

Use actual qualification to check for regressions. Compare five clean runs as they accrue before claiming a saving. Roll back this second experiment by restoring the race filename, rejoining the Grand Final group to Beach and reverting the matching ownership edits together. Keep the #392 tests intact. #384 owns the root checkpoint and #390 owns the engineering roadmap. This branch does not edit their shared roadmap file.
