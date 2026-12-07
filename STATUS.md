# Project Status

Last updated: 2026-12-07

## Current direction: finish the existing game

- David approved the [completion roadmap](ROADMAP.md#finish-the-existing-game-before-expansion) on 6 December under [UV-D032](DECISIONS.md#uv-d032---complete-the-valley-and-its-four-cups). The Whispering Woods Cup and Crystal roster change is released. The Beach area and its pier and station precede the Beach Cup, followed by the Valley Grand Final.
- Continue the [progression audit](docs/work-packages/R6.5-WP19-PROGRESSION-AUDIT.md) and refresh the [quest library draft #350](https://github.com/tametheboardgame/unicorn-valley/pull/350) and route repairs against current main. Crystalarium C24 remains tracked in [#355](https://github.com/tametheboardgame/unicorn-valley/issues/355). Story House expansion [#329](https://github.com/tametheboardgame/unicorn-valley/pull/329) and Pond Leap expansion [#289](https://github.com/tametheboardgame/unicorn-valley/pull/289) remain deferred. WP19I, WP18H and WP17 remain the current-game exit gates.

## Current integrated main

- [Whispering Woods Cup PR #367](https://github.com/tametheboardgame/unicorn-valley/pull/367) merged at `5bab23812717c255064eb120264c30e9f29c483b` on 7 December 2026 following owner approval. [Exact-head CI #47828305837](https://github.com/tametheboardgame/unicorn-valley/actions/runs/47828305837) passed on `22258f2` after a bounded retry, including the full six Chromium shards, compatibility, whole-game smoke and Merge Gate. The Nova/Sunrise journey retained all original assertions and the 90-second deadline. Cloudflare Pages reported a successful deployment of `5bab238` ([deployment](https://1ab89d34.unicorn-valley.pages.dev/)). Independent live browser replay was unavailable in this execution environment; post-merge main CI #47837509601 is separate and was running at this checkpoint. The [Woods work package](docs/work-packages/RACE-WP3.1-MOONCAP-GROVE-CUP.md) records the release.
- **Next World slice:** [Starlight Beach transport frontage draft #368](https://github.com/tametheboardgame/unicorn-valley/pull/368), followed by the Beach Cup and Valley Grand Final. The root progression audit remains active; the Beach package file is on its draft branch, not yet on main. Shoreline Surge #351 has been refreshed to current main and remains an independent draft.

- The painted creator and cast [PR #366](https://github.com/tametheboardgame/unicorn-valley/pull/366) merged at `f7b482923bc37be27401d898ce3fa70d3c1a6a49` on 6 December. The [exact-head CI run](https://github.com/tametheboardgame/unicorn-valley/actions/runs/47644043799) passed all six Chromium shards, compatibility, build, whole-game smoke and the Merge Gate. The live game served the matching bundle and painted atlases, opened the painted creator and restored a named player through Continue.

- [Crystal Cup Raceway PR #362](https://github.com/tametheboardgame/unicorn-valley/pull/362) merged at `bb9369c8fc6591b07d5b49895af70c55cc191be3` on 5 December 2026 with approval for the merge and deployment. [CI #47507330767](https://github.com/tametheboardgame/unicorn-valley/actions/runs/47507330767) passed on `fedd4dac`, including all six Chromium shards, browser compatibility, whole-game smoke and the Merge Gate.
- The [live game](https://unicorn-valley.pages.dev/) served the same assets as the [Crystal Raceway deployment](https://a12269d4.unicorn-valley.pages.dev). Production confirmed startup, save and Continue, and the normal Raceway unlock clues. The [Raceway work package](docs/work-packages/RACE-WP1.1-CRYSTAL-CUP-RACEWAY.md) records the release.
- [Crystalarium C23C PR #346](https://github.com/tametheboardgame/unicorn-valley/pull/346) merged at `d835e86fea29c377e4ea72656320a4de805ffbfc` on 30 November 2026 with owner approval for the merge and live release. [CI #46439712951](https://github.com/tametheboardgame/unicorn-valley/actions/runs/46439712951) passed on PR head `12388ce`, including all six Chromium shards, cross-browser compatibility and the Merge Gate.
- The [live game](https://unicorn-valley.pages.dev/) served the same entry, Crystalarium scene and scene stylesheet as the qualified build. The production browser completed First Hum, counted all twelve Storage slots and confirmed that the completed order survived leaving and reloading. The approved changes cover phone and zoom layouts, keyboard and spoken feedback, and access to all twelve Storage slots on narrow screens.
- [Runner repair and progression checkpoint #341](https://github.com/tametheboardgame/unicorn-valley/pull/341) merged at `e8b8383dc874f06314d52060ae48e43c1a8a47f8` on 30 November 2026. Its [exact-head CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/46405751888) passed all six Chromium shards, cross-browser compatibility, whole-game smoke, static, unit and build checks, and the Merge Gate.
- At the runner-repair checkpoint, the live game loaded the matching JavaScript bundle, showed all 17 titles in the Story House catalogue and returned to the menu. A fresh browser save opened Moonflower Glade, survived reload and returned through Continue.
- The current package is the [existing-game progression audit](docs/work-packages/R6.5-WP19-PROGRESSION-AUDIT.md). The Old Garden Gate, quest library, Shoreline Surge, Woods quests and Coral Beachcombing drafts have been refreshed to the runner repair.

## Accepted gameplay baseline: Crystalarium C23B

- Owner-approved [World C23B PR #344](https://github.com/tametheboardgame/unicorn-valley/pull/344) merged at `1d8398035ec6a960a30e2b17d7ebbc2cd95fd49e` on 3 November 2026. [Exact-head CI #41647612081](https://github.com/tametheboardgame/unicorn-valley/actions/runs/41647612081), attempt 2, passed Tier 0, full unit, build/performance, whole-game smoke, six Chromium shards, seven browser profiles and protected Merge Gate after a bounded retry of unrelated Firefly, atmosphere and movement checks.
- **C23A touch and order-card polish** merged earlier through [PR #343](https://github.com/tametheboardgame/unicorn-valley/pull/343) at `7fa784e1785680aec9371bbc6eefb3913e9ffdbb` after fully green [CI #41340029772](https://github.com/tametheboardgame/unicorn-valley/actions/runs/41340029772). C23B added the board-first **portrait tablet** arrangement, full-width tools and horizontally swipeable multiple orders while preserving the accepted core and native phone view.
- C23B was the previous accepted tablet layout baseline. The integrated release record above supersedes its C23C follow-up status.
- **CI health:** the Chromium static-six and protected tests remain mandatory. A possible selected-browser Tier 2 25-minute envelope pressure with the growing Crystalarium suite is tracked in [issue #347](https://github.com/tametheboardgame/unicorn-valley/issues/347), linked to the standing [CI review #320](https://github.com/tametheboardgame/unicorn-valley/issues/320). No skipped/regression checks, changed global shards, or relaxed timeouts are authorised by this observation.
- The product branches retain their independent stream state. `PROJECT_STATE.json` records the verified integrated baseline. Production publication remains separately gated.

## Previous integration checkpoint: Crystalarium C17–C21 pilot


### Crystalarium C17–C21 playable tablet pilot integrated

- [World PR #337](https://github.com/tametheboardgame/unicorn-valley/pull/337) is **merged** into `main` at the verified integration SHA `d45acf0c76f819da70a554e10cbba9aadab7265f` (1 November 2026). The original short Grotto entrance melody remains separate. The illustrated **full Crystalarium merging game** is now in the production branch: 42 sockets, 50 staged Resonance Orders, direct merge/ready-card Offer, 12-slot Storage, Growth Potion and Brook Spring, Brook Wash one-drop refunds, and independent Just Games/world saves.
- Authoritative [CI #41301379005](https://github.com/tametheboardgame/unicorn-valley/actions/runs/41301379005) **passed on the exact PR head `f6f2dfc` after a bounded retry**. Verified Tier 0, full unit, build/performance, whole-game smoke, all six Chromium shards, seven compatibility profiles and exact-head Merge Gate green; the initially failing unrelated R5 weather-key edge test succeeded on retry. **This is verified GitHub integration evidence, not independent verification that Cloudflare production deployment has completed.**
- At this pilot checkpoint, the next World tasks were the C22 tutorial, C23 responsive and accessibility polish, and C24 extended playtesting under the [C17–C24 staged roadmap](docs/work-packages/R6.5-WP19H6.9C17-C24-CRYSTALARIUM-ILLUSTRATED-REDESIGN-ROADMAP.md). C22 and C23A/B have since integrated.
- Child pilot review should exercise Just Games → Crystalarium → Resonance Patterns, tap/drag matching crystals, Growth Potion/refill, Storage, offer-ready cards, Save/Continue, orientation and legibility. Record touch/layout issues under C23 without rewriting the accepted desktop UI. Cloudflare Pages is configured to deploy `main` automatically to [unicorn-valley.pages.dev](https://unicorn-valley.pages.dev/), but the live deployment SHA has not been independently verified in this checkpoint.
- **Parallel safety:** No unrelated Story House, Mini Games or shared test architecture changes are included in this docs-only integration checkpoint; historic World and engineering checkpoints remain below.

## Previous integration checkpoint — 22 October 2026

## Crystal Brook H6.5A integrated and next World stage

- [World PR #328](https://github.com/tametheboardgame/unicorn-valley/pull/328) **merged** with verified `main` integration SHA `b374aea19ae03a98a303d4a5ee0f972b0616ee57`. The human-approved area visuals, faceted crystal colliders, Grotto/Reflection Pool, feeder confluence and stepping-stone crossing are in `main`. Exact PR-head [CI #39755450820](https://github.com/tametheboardgame/unicorn-valley/actions/runs/39755450820) passed Tier 0, unit, build, smoke, all six Chromium shards, seven cross-browser profiles and Merge Gate. This is repository integration verification, **not** a claim of separate production release.
- **Next World slice:** `R6.5-WP19H6.7` environment, residents and interaction remediation. The World stream is unclaimed between PRs; no H6.7 implementation is started by this documentation checkpoint.
- **Racing deferral:** H6.6 and Rainbow Run H5 hub polish are explicitly moved with MG-WP11 to one consolidated Racing Programme after **all** exploration areas are accepted; current working race hub entry/return remains supported. See the top-level `ROADMAP.md` for future RACE-WP0–WP5 boundaries.
- **Parallel safety:** Story House SH2.0 and Just Games MG-WP7 remain separate PRs. This checkpoint has no game source changes or other product stream edits.

## Archived previous engineering checkpoint

Last checkpoint: 2026-10-15

## Integrated main and ENG-WP3 close-out

- Last verified integrated `main` is **`cb4e3e6b3cff8e79640c53037232c7b9bba7aa20`**, the actual merge SHA from [ENG-WP3 close-out PR #321](https://github.com/tametheboardgame/unicorn-valley/pull/321). Its exact-head [CI #38702524201](https://github.com/tametheboardgame/unicorn-valley/actions/runs/38702524201) passed on attempt 1: Tier 0, unit, build, smoke, original six Chromium shards, all seven browser-compatibility profiles, independent coverage and Merge Gate. Before that, root checkpoint [PR #318](https://github.com/tametheboardgame/unicorn-valley/pull/318) merged as `6074a8ed3238ccaf29d412be9bb592838d509aac`, after the qualified foundation [PR #316](https://github.com/tametheboardgame/unicorn-valley/pull/316).
- **ENG-WP3.3 and parent ENG-WP3 are complete as evaluated, with non-six activation deliberately declined.** WP3.1 independent telemetry and WP3.2 observational six/eight/ten/twelve planning remain available. The actual authoritative `main` uses the **original static-six Chromium Playwright runner**, full compatibility profiles and exact-head Merge Gate. No gameplay test assertions or product code are changed.
- Experimental [PR #319](https://github.com/tametheboardgame/unicorn-valley/pull/319) passed fresh full eight-shard [CI #38609186912](https://github.com/tametheboardgame/unicorn-valley/actions/runs/38609186912): 8/8 Chromium, independent reconciliation of **311/311** identities (308 passed, three genuine skips), full seven-profile Tier 4 and Merge Gate. It **closed unmerged**, retaining only a small independently tested fail-closed status/summary integrity improvement via this engineering close-out PR.
- Optional cross-browser splitting (WP3.4) is deferred. Operational review/maintenance (WP3.5) is adopted in `AGENTS.md`, `TESTING.md` and tracking [issue #320](https://github.com/tametheboardgame/unicorn-valley/issues/320). The independent [ENG-WP2.5E repository-admin protection task #313](https://github.com/tametheboardgame/unicorn-valley/issues/313) remains open.

## Performance decision

| Full green run | End-to-end | Longest Chromium shard | Combined Chromium job elapsed |
| --- | ---: | ---: | ---: |
| Six-manifest [CI #38547129599](https://github.com/tametheboardgame/unicorn-valley/actions/runs/38547129599) | 14m48s | ~12m42s | ~69.1 runner-min |
| Eight-way [CI #38609186912](https://github.com/tametheboardgame/unicorn-valley/actions/runs/38609186912) | 14m20s | ~10m11s | ~76.1 runner-min |

An unpaired **28-second / 3.2% overall** advantage at approximately **10% more Chromium runner-minutes** does not demonstrate enough repeatable benefit to activate 8/10/12. Tier 4 compatibility ran ~12m21s in the clean eight-way qualification, showing the broader workflow critical path. Keep static-six.

## Mandatory proactive test-health review

- Engineering/integration owner performs **monthly monitoring and a written quarterly assessment**, first due **15 January 2027**, tracked by [#320](https://github.com/tametheboardgame/unicorn-valley/issues/320).
- **Earlier review** if test identities reach **374+**, **3/5** clean full runs take **25+ minutes** to Merge Gate, **3/10** qualifying runs need retries (or any repeatable deterministic required-gate failure), or **3/5** green Tier 4 runs take **15+ minutes**.
- Trigger requires bounded investigation and a documented keep/change decision, **not** automatic shard escalation or weakened required checks. New scheduler activation needs independently qualified repeatable performance, runner-cost and rollback evidence.

## Next integration

The ENG-WP3 close-out [PR #321](https://github.com/tametheboardgame/unicorn-valley/pull/321) has merged with all protected checks green. This documentation-only checkpoint reconciles its real integration SHA; then engineering ownership hands back to independent product streams. Independent World, Just Games and Story House work continues under stream-local state/PR ownership. No production deployment is authorised.
