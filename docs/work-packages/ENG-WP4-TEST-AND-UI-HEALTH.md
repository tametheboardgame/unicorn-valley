---
id: ENG-WP4
title: Test duration and shared game controls
status: in_progress
autonomy: green
depends_on: [VALLEY-WP06C]
parallel_safe: false
human_gate: none
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Preserve every Chromium case and static six assignment policy across spec moves
---

# ENG-WP4 A and B · Measurement and first experiment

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
