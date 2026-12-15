# ENG-WP4 engineering review · 15 December 2026

**Hold the static six. Review the movement fix and control pilots separately.** This is a snapshot against main `452c7622` after [#392](https://github.com/tametheboardgame/unicorn-valley/pull/392). No change to release status, gate policy or stream ownership. The timing target remains open.

## Playtest routes

Each preview is a different build. Use the head shown for each decision. Test real sound, fullscreen, rotation, touch and return on hardware. Record device, browser, orientation, entry path and the first unexpected action.

| Change | Visit | Check |
| --- | --- | --- |
| [#395](https://github.com/tametheboardgame/unicorn-valley/pull/395) · 62abb0fa | [Weather and movement](https://7e418d3e.unicorn-valley.pages.dev/) | Observe the intended weather before key release. Keep both phone and tablet budgets. |
| [#397](https://github.com/tametheboardgame/unicorn-valley/pull/397) · e4e4d29d | [First walk](https://306b9df3.unicorn-valley.pages.dev/) | Move immediately, wait and repeat. Reload, choose Continue, then switch away and return. Try keyboard and touch. |
| [#394](https://github.com/tametheboardgame/unicorn-valley/pull/394) · 26fd2020 | [Grand Final](https://1033176c.unicorn-valley.pages.dev/) | David to review timer, Pause, mute, fullscreen, rotate, Resume, Restart and Leave with no accidental jump. |
| [#398](https://github.com/tametheboardgame/unicorn-valley/pull/398) · d27f31f8 | [Golf controls](https://94d565f6.unicorn-valley.pages.dev/) | Open practice twice. Toggle sound, cancel a drag, putt, use Escape and check input on return. |
| [#400](https://github.com/tametheboardgame/unicorn-valley/pull/400) · 4a1d397d | [Phaser controls](https://e84aae65.unicorn-valley.pages.dev/) | Check Rainbow Disc → Standard and Wobbly Cake → Back to Games. |
| [#401](https://github.com/tametheboardgame/unicorn-valley/pull/401) · e1e22691 | [Compact catalogue](https://07e0b60f.unicorn-valley.pages.dev/) | Focus Crystal Lantern Trail under Rainbow Run Racing. Escape then Enter should reopen details. Try enlarged text. |
| [#402](https://github.com/tametheboardgame/unicorn-valley/pull/402) · b012bb30 | [Golf recovery](https://cd57d253.unicorn-valley.pages.dev/) | In a test save, finish a turn, reload and resume. Check one charge per group and intact recent purchases. |
| [#403](https://github.com/tametheboardgame/unicorn-valley/pull/403) · b47d4421 | No confirmed preview URL at capture | Verify Title, save, Continue, first Arcade entry, audio and lazy scenes before rollout. |

## Visual evidence

Local Chromium with a TrueType fallback. The combined rehearsal used the runtime and journeys from #391, #394–398 and #400–403 with the Pier Puck check moved once. The #396 scripts were at ed77c16b. This local combination has no hosted gate. The two instrumented race journeys stopped after capture. These images document layout only.

[Desktop 1280×720](eng-wp4/desktop.jpg) · [Tablet landscape 1024×600](eng-wp4/tablet.jpg) · [Paused](eng-wp4/paused.jpg) · [Tablet portrait 768×1024](eng-wp4/portrait.jpg) · [Phone 390×844](eng-wp4/phone.jpg)

![Grand Final on a landscape tablet with Pause clear of the controls](eng-wp4/tablet.jpg)

On the landscape tablet, Pause began at y=36 before the fix. It now begins at y=68, eight CSS pixels below the group. In each of the five race samples one group was present and each centre hit the intended button. Check the portrait timer and race deck independently of these hit tests.

[Practice on tablet](eng-wp4/golf.jpg) · [Catalogue at 320×700](eng-wp4/games.jpg) · [Control ownership and exceptions](https://github.com/tametheboardgame/unicorn-valley/blob/4a1d397d5fec13de5c562946f03c41d37aaf0a76/docs/engineering/ENG-WP4-CONTROL-AUDIT.md)

Golf released its frame loop and keyboard capture on forced shutdown. The lost-capture regression previously blocked the next putt. Two idle handovers produced zero paints over 13 callbacks versus 13 active. The two shared Phaser buttons matched the original idle and hover crops. The compact catalogue kept at least 12 CSS pixels of heading clearance in the local scale probes. Physical zoom remains open. Story House covers shell actions in the sampled layouts. Leave the reader and its keyboard order to its owner for review.

## First movement · #393 item one only

Phaser **4.2.1** limited the simulated step to 16.7 ms for 120 recovery frames. A slow display could report the intended 300 px/s body speed while covering much less ground. #397 keeps two recovery frames, smoothing and stall handling. Walk, terrain and Gallop speeds stay unchanged. The fixed 30 Hz Continue test measured about 90 px before and 180 px after over the measured interval. [Focus checks](https://github.com/tametheboardgame/unicorn-valley/pull/397#issuecomment-7718547812) recorded zero speed on blur and 180 px following focus restoration.

One sequential Chromium pass on each local build, fresh contexts, no shared trace directories. Keyboard at 1280×720, emulated touch at 1024×768. Start at x=2,050 on the westward Glade path, directly or using the real Continue button. Repeat after 132 more frames. A 30 Hz ceiling still allowed slower software-rendered frames. Each pair below is **cold / warm**. Delay measures from the browser keydown or touchstart event to the first observed movement, excluding automation dispatch. Frame interval and travel use samples 9–26.

| Route | Build | Input to movement (ms) | Mean frame (ms) | Travel (px/s) |
| --- | --- | ---: | ---: | ---: |
| Desktop direct | Main | 102 / 101 | 77 / 75 | 64 / 316 |
| Desktop direct | Rehearsal | 98 / 110 | 82 / 88 | 290 / 289 |
| Desktop Continue | Main | 95 / 104 | 73 / 80 | 68 / 305 |
| Desktop Continue | Rehearsal | 96 / 89 | 80 / 79 | 306 / 299 |
| Tablet direct | Main | 112 / 112 | 82 / 101 | 59 / 294 |
| Tablet direct | Rehearsal | 108 / 130 | 82 / 95 | 301 / 297 |
| Tablet Continue | Main | 102 / 112 | 83 / 84 | 59 / 304 |
| Tablet Continue | Rehearsal | 117 / 98 | 89 / 83 | 294 / 296 |

Cold travel recovered across all four routes. Cold touch response after Continue was 15 ms slower in this sample. The build combines changes and the timings include rendering variability. This supports a movement fix, without establishing faster input or physical tablet performance. In a separate earlier reload and Continue probe, desktop travel went from 45 to 305 px/s and emulated tablet from 30 to 215 px/s. The latter averaged 214 ms per frame on the candidate. Recheck on hardware, including audible Safari.

## Timing and coverage

Use [#391’s measurement method](https://github.com/tametheboardgame/unicorn-valley/blob/623a1869f9c97cf6f75f611f709884be07d6aeee/docs/work-packages/ENG-WP4-TEST-AND-UI-HEALTH.md). Gate minutes span plan start to gate end. Occupancy sums job log intervals approximately. The samples below have different inventories or code paths. Draft checks confer no merge authority.

| Sample | Gate min | Slowest Chromium min | Total runner-min |
| --- | ---: | ---: | ---: |
| Historical median | 33.0 | 31.4 | 143 |
| Target | ≤26.4 | <30 | ≤143 |
| [#391 second split](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49371090975) | 38.7 | 31.5 | 170.6 |
| [#396 static control at ed77c16b](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49395137006) | 32.49 | 30.88 | 152.06 |
| [#399 opt-in fixture, static CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49417964578) | 31.89 | 30.29 | 155.65 |
| [#403 main layout](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49439259029) | 34.46 | 32.48 | 158.04 |

### Dedicated Crystalarium job

[One hosted comparison](https://github.com/tametheboardgame/unicorn-valley/issues/320#issuecomment-7717007867) at ed77c16b yielded **zero clean pairs**. First-attempt Chromium cost rose from 130.46 to 143.28 runner-minutes (+9.8%). The board worker took 21.79 minutes and the longest other worker 28.71. Workers started within 2.1 seconds of each other. Queue delay and billed cost are unknown. Pier Puck return failed on slot 4. Comparison failed closed. Rerunning the failed jobs alone brought total shadow occupancy to about 170.29 minutes. Exclude this retry from clean comparisons.

- [Recovered reports](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49395128070/job/152085516973) matched 546 identities. Slots 1–6 had 76/73/72/72/74/71. Slot 7 had 75 full-game and 33 Resonance Garden cases. Of 546, 543 passed. Three conditional mobile skips covered portrait touch layout, portrait creator controls and Talk to Pip.
- [#396 guard update](https://github.com/tametheboardgame/unicorn-valley/commit/ec5fbde4e676433bca712c1246a29d57d86cbb2a) replayed the original reports locally. It rejected a noncanonical duplicate slot, swapped report files, a stale skip line, a wrong board filename and swapped identities. All five had passed the old comparison. No extra hosted shadow sample.
- Combined rehearsal discovery matched all 549 identities including the new cases. Shadow counts 77/73/72/76/72/71 plus 108 board. Returning to ordinary six gave 99/86/118/64/92/90. This is discovery only.
- [#399](https://github.com/tametheboardgame/unicorn-valley/pull/399) at 59a770e3 timed a returning sandbox player in both orders. Title to visible board cell took 5,137 vs 1,663 ms and 4,593 vs 1,695 ms (menu vs isolated). Compared all 42 cells and persisted state before and after a drag. Keep first-visit guide, real catalogue entry, world save, reload and return journeys. Two trials cannot establish suite-wide savings.

Keep the optional workflow separate and the protected six unchanged. Omit #396 and #399 to drop the experiments. Retain #391’s file mapping only if its balance is accepted. Rejoin moved tests with ownership entries together on rollback. Await five comparable clean pairs and adoption approval before any scheduler change.

## Integration and recovery

1. [Main weather log](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49369257059/job/151938345349) stayed Clear while expecting Gentle Rain. Review #395 before its dependent #397. During integration with #391, carry the Pier Puck checks to the moved Arcade file once and preserve the Grand Final journey. Undo the clock override independently if device play regresses.
2. Keep #394 for David. Review #398, #400 and #401 independently. Roll back each pilot with its matching tests. #402 rejects mismatched open scorecards on scoring and abandonment. Identical histories remain indistinguishable and concurrent saves have no lock. The schema is unchanged.
3. [#403 engine measurements and rollback](https://github.com/tametheboardgame/unicorn-valley/blob/b47d442184b29bf9c212d9f9269efe72e4ee7b04/docs/08-PERFORMANCE-BUDGETS.md) show 572,012 → 538,743 initial gzip bytes with 108 JS chunks. Four local pairs gave cold medians of 756 → 797 ms for Title, 942 → 955 for Continue and 1,254 → 1,210 for Arcade. Only the byte saving is clear. Hosted draft CI passed 1,075 units, 15 smoke, 543 Chromium and 63 compatibility checks with 3 and 21 skips respectively. No budget increase.
4. [#384](https://github.com/tametheboardgame/unicorn-valley/pull/384) owns root reconciliation and [#390](https://github.com/tametheboardgame/unicorn-valley/pull/390) owns the roadmap. Review operating and testing docs at integration. Correct #397’s provisional version and include all eight affected specs. Use world and just-games on #398. Refresh against current main after each approved integration, finalise each impact record and require full exact-head Merge Gate. Keep production and physical acceptance separate.
