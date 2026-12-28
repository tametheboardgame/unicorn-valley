---
id: VALLEY-WP07B
title: Every released mini-game - portfolio quality and depth
status: complete
autonomy: amber
depends_on: [VALLEY-WP00, VALLEY-WP07A]
parallel_safe: true
human_gate: Grouped preview acceptance and separate combined release authority met; physical tablet WP18H remains separate.
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Portfolio coordination and completed combined qualification; bounded family contracts and exact integration evidence retained.
---

# VALLEY-WP07B — every mini-game, properly finished

## Released · 28 December 2026

David accepted all 13 changed families and authorised their combined release on 27 December. The reviewed [combined PR #442](https://github.com/tametheboardgame/unicorn-valley/pull/442) merged at `b14e2bf27947d05286b61d1446eb1e04fceec696` and both Pages hosts deployed. [Exact-head qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52177931563) passed on attempt 3, including all six Chromium shards, compatibility and Merge Gate; [candidate smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52177931472) and [production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52186914820) passed. The later [test-only readiness repair #445](https://github.com/tametheboardgame/unicorn-valley/pull/445) at `49897fde92f6923cb65edb188a3e9660123c0bc4` passed [qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52196307140) and [production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52204442337). [Final main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52204442379) passed on attempt 2, all six Chromium shards, cross-browser compatibility and Merge Gate. Firefly and the village performance shard passed the failed-job retry without changes to test timing or thresholds. The [release ledger](VALLEY-WP07B-LEDGER.md#released--28-december-2026) is the source of exact integration evidence. The independent native tablet and whole-section acceptance remain WP18H, WP19I and WP17; no claim that physical device testing has been completed.

All 18 existing families were assessed; 13 received approved changes and five retained their released implementations (Crystalarium, Pier Pulse, Moonlight Maze, Moonbeam Golf and Critter Crossing). The next bounded package is [WP07C Story House](VALLEY-WP07C-STORY-HOUSE-CLOSEOUT.md). Earlier criteria and handover steps below remain as the original governing plan.

### Owner-approved close-out follow-ups · 28 December

After the release, David requested the [Racing catalogue and spacing correction](VALLEY-WP07B-RACING-CATALOGUE.md) and [held-crystal artwork correction](VALLEY-WP07A-CRYSTALARIUM-COMPLETION.md#held-crystal-artwork-follow-up--28-december-2026). These are targeted fixes to the released portfolio, not new game families or a repeat of the five retained games. Both previews were accepted and combined release authorised at 10:23 GMT. Combined [#450](https://github.com/tametheboardgame/unicorn-valley/pull/450) merged and deployed at `125307e5872c1e9ee70083d2d7461b5631477048`; [final main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52285715525) and [production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52285715343) passed. Story House audit authorised at 12:08 GMT. Keep physical tablet acceptance separate.

## Owner direction (26 December 2026)

David approved expanding WP07B from a defect-only audit into a systematic quality, presentation, difficulty and depth pass over **every released mini-game**. The Arcade is the quality reference. Each game should feel like a genuinely fun, substantial game in its own right, not merely an interaction attached to a quest. Preserve the identity and good decisions already made. Do not create an unrelated new game or destination; bounded improvements to existing levels, mechanics, modes, difficulty and replayability are expressly within this programme.

The approved five steps, supplemented by four agreed acceptance criteria, are the governing checklist. This decision supersedes older defect-only language for WP07B; it does not reopen the independent future MG expansion roadmap or move Candylane or the later Valley sections forward.

## Nine acceptance criteria per game

| # | Criterion | Required evidence before calling the game finished |
|---|---|---|
| 1 | Baseline defects | Play the current integrated build through ordinary entry and a complete round, not only diagnostics. Record actual failures, confusing controls and rough edges with reproducible steps, severity and screenshots. Repair confirmed defects. Preserve already-working behaviour. |
| 2 | Arcade-quality graphics | Compare actual captures at normal play scale with released Starlight Arcade and Moonbeam Golf. Replace genuinely weak/placeholder assets, improve coherent themed playfield, characters/objects, icons, readable labels, consistent typography and feedback. Avoid repainting already excellent games or simply enlarging decorations at the expense of play space. Verify legibility, contrast, animations, portrait/landscape and representative screenshots. |
| 3 | Fun and adjustable challenge | Each game has a genuinely accessible way to learn and win, a normal enjoyable challenge, and a harder mastery opportunity. Prefer an understandable selectable Easy/Normal/Hard, relaxed/practice, or meaningful level sets appropriate to the mechanic. Allow a player to choose an easier or harder route without losing established progress. Difficulty must change meaningful mechanics such as opponent skill, complexity, layouts, timing windows or objectives, not just speed. Validate both extremes and normal play on touch. Where an existing progression or race-assistance system already satisfies the goal, document it and reuse it; no unnecessary difficulty toggle. |
| 4 | Sufficient depth and size | Ensure a complete satisfying play loop and enough distinct content or replay variety to sustain repeated voluntary play. Identify what makes a second or third session different. Existing games may need more authored levels, courses, puzzles, recipes or scenario variety, where appropriate. For a short arcade round, depth may come from mastery, choices, fairness and scoring rather than padding duration. Do not inflate counts, make repetitive grinding compulsory or impose a universal session length. Set each game's concrete content target after the baseline inventory; validate the full range, including the end and replay. |
| 5 | Final regression | Re-run the original baseline after all graphics, mechanics and depth changes, then test the affected variants, outcomes, save/reload, return routes and relevant existing contracts. Verify fresh and older saves and actual preview play, not just green units. No new broken routes, inappropriate art or interactions, hidden controls, duplicate charges or lost progress. |
| 6 | Easy to learn | Use a short visual/interactive, skippable and replayable tutorial where needed; teach through play. Tablet and touch goals and gestures first, desktop shortcuts secondary. Make the first round forgiving, next action obvious, buttons readable and touch targets at least the shared minimum where applicable. Support sound-off, reduced motion and supported orientations. Never rely solely on colour or sound for a critical cue. |
| 7 | Progression and replayability | Provide a coherent learning-to-mastery path through appropriate challenges, meaningful optional unlocks, records, personal bests, new patterns or variety. Keep existing progression and unlocks; no arbitrary mandatory grinding, daily pressure or prerequisite that blocks the Adventure story. Practice/retry remains low friction. |
| 8 | Satisfying outcomes | Show an understandable result, actual score/progress and actual reward where applicable; include win/loss/draw/partial completion and retry/replay/return as relevant. Make failure informative and recoverable, not punishing. Preserve accepted Adventure Shimmer/ticket payouts, fees, cosmetic economy and reward idempotency; do not rebalance the whole economy without an explicit design decision. |
| 9 | World/Just Games integration | Use one canonical implementation, stable catalogue ID and manifest/launcher/session/outcome contract. Verify each legitimate Adventure entry and Just Games variant, prerequisites/unlocks, correct caller return, pause/exit/retry/resume/reload, and context-safe persistence. Paid arcade rounds cannot double-charge or duplicate awards; free practice is isolated and cannot alter Adventure inventory, currency, story, quests or records except existing expressly permitted sandbox persistence. Verify real routes, normal save and Continue. |

A game can pass a criterion with **verified existing behaviour** rather than a change. Explain any genuinely inapplicable criterion and what equivalent player value covers it. A complete checklist is not mechanical box-ticking: use actual play and judgement. In particular, do not rewrite Crystalarium or the recently approved Arcade merely to create work.

## Step 0 — freeze the actual released inventory

The [portfolio ledger](VALLEY-WP07B-LEDGER.md) carries the source and deployment baseline, actual variants, evidence, gaps and handoff. The catalogue below is the initial planning reference.

Use current `main` and its exact deployed build. Read AGENTS.md, PROJECT_STATE.json, STATUS.md, this work package, the [main completion roadmap](../R6.5-VALLEY-STORY-AND-COMPLETION-ROADMAP.md), [MINIGAMES-ROADMAP](../../MINIGAMES-ROADMAP.md), [platform contract](../architecture/MINI-GAME-PLATFORM.md), ENGINEERING-STANDARDS.md, TESTING.md and ACCEPTANCE.md. Check open PRs, stream ownership and work already approved/released. Do not assume source counts mean gameplay works.

Start with `src/game/minigames/MiniGameCatalogue.ts`, SceneManifest and the world launchers. Expand the inventory to every player-visible mode, course, machine, difficulty and actual alternate route. Check unregistered activities (e.g. Coral Picture Hunt and the vending machines) without treating every ordinary quest interaction as a new mini-game. Record intentional world-only/purchase/quest interactions separately; no silent omission. If the inventory differs from the list below, keep the verified list and explain why in the ledger.

### Initial portfolio inventory (18 current catalogue families, verified 26 December)

The suggestions are **starting questions, not a requirement to implement untested mechanics**. Choose the smallest coherent changes after playing each current game. Group variants under one family and check each variant.

| Game / stable ID | Review focus / possible depth |
|---|---|
| Rainbow Disc / rainbow-disc | Match and practice; readable throwing/catching, opposition, varied tactics and genuinely forgiving practice; preserve validated MG-WP6. |
| Sunbeam Chess / sunbeam-chess | Teaching path, usable hints and satisfying opponent strengths, pause/retry, legal moves and recognisable pieces. Preserve MG-WP5 and later full Chess Academy scope. |
| Wobbly Cake / wobbly-cake | Clear measuring, stirring, stacking and decorating; varied optional recipes or skill challenges if baseline needs depth; meaningful visible cake payoff. |
| Firefly Lantern / firefly-lantern | Normal, Multicolour, Endless; use the already accepted mode depth as a reference; controls, scene, feedback and difficulty fairness. |
| Lily Pad Leap / pond-leap | Jump readability, increasing route/layout complexity, relaxed versus harder timing, fair restart. Coordinate prior MG-WP7 draft rather than duplicating it. |
| Coral Beachcombing / coral-beachcombing | Varied searches, readable targets, hints and return/reward. Also assess Coral's separate Picture Hunt (ten scenes; art pass already in WP08B). Coordinate scope, don't double-redesign. |
| Crystalarium / crystalarium | Opening Melody and Resonance Garden; reuse WP07A exact evidence for C24, fresh/advanced/legacy saves, confirmation, return and isolated progress. Only investigate actual unresolved gaps; do not repeat approved work or replace chapter progression with arbitrary difficulty settings. |
| Pearl Pitch / pearl-pitch | Short skill loop, meaningful target/timing difficulty, accuracy feedback and scoring. |
| Starlight Reels / starlight-reels | All three cabinets, timing and readability, fair outcome; never add paid real-world stakes or real-world gambling incentives. |
| Cloud Claw / cloud-claw | Predictable claw/drag and release, variety and skill across attempts, prize/ticket accuracy; clarify controls without making it unwinnable. |
| Pier Puck / pier-puck | Touch steering vs bot strengths, fair physically readable goals, final score, correct tickets for actual goals and win/loss. |
| Tidepool Billiards / tidepool-billiards | Aim/power, pockets/physics, puzzle variety and accessible assistance if needed; preserve approved pool gameplay. |
| Pier Pulse / pier-pulse | Two/three/four buttons, all existing speeds, note legibility, fair input/latency and variety; preserve chosen difficulty options. |
| Lantern Darts / lantern-darts | Transparent aim/force, achievable accuracy and harder target challenges, fair result. |
| Moonlight Maze / moonlight-maze | All three levels, power-ups, fair difficulty curve and enough distinct pathways; substantial later expansion remains reserved unless bounded improvement needed now. |
| Moonbeam Mini Golf / moonbeam-golf | Six existing holes, tutorial, solo and 2–10 pass-the-tablet players; challenge/route variety, fairness, turns and recovery; preserve group price and no-ticket rule. |
| Critter Crossing / critter-crossing | Ten levels and existing quest unlock, switches/bridge and stars, increasing complexity, hint/retry, replay, no reward duplication. |
| Rainbow Run Racing / rainbow-run-racing | Every course and riding trail in catalogue, 16 Cup events, gallop/surf/kart and Valley Grand Final. Verify assistance, controls, race fairness, medals/awards/replay; preserve Cup/Grand Final progression, race IDs, earned trophies and existing bests. Coordinate #433 engineering test readiness; not a licence to waive checks. |

The Arcade reference includes the shared entry/payment/ticket/prize loop, both floors and vending. Check it once across representative modes plus specific per-cabinet differences, avoiding duplicated integration work. Racing is a family with distinct input/mechanics rather than a single checkbox; verify each listed event and Grand Final transitions.

## Execution — minimal human input, evidence-first

Use a single persistent project chat for orchestration; use the repository as the source of truth and maintain a resumable ledger. No need to request approval between every bug fix, test or asset iteration. Phase suggestions:

- **WP07B.0** — read-only baseline portfolio inventory and issue/depth/graphics assessment. Capture before screens and a ranked backlog. Identify already-good elements; record owners, active PR overlaps, exact base and comparable quality reference. Independent audit may start while WP07A qualifies; do not merge dependent work against a stale main.
- **WP07B.1** — earlier/world games (Disc, Chess, Cake, Firefly, Lily Pad, Beachcombing). Start where the gap is largest; do one coherent game at a time unless genuinely independent. Include before/after previews, meaningful challenge modes and authored content where justified.
- **WP07B.2** — Arcade and golf/critters. Reuse recent good assets, touch and pricing decisions; test every cabinet/variant, improve only validated gaps. Coordinate Coral Picture Hunt and other art already owned by WP08B.
- **WP07B.3** — racing/trails/Cups/Grand Final. Record complete event inventory; validate accessible and challenging settings, visual quality and continuity; no changes to race progress or reward commitments without decision.
- **WP07B.4** — integrated regression of all improved and unchanged families, Crystalarium evidence reconciliation, launch/return paths and compact portfolio review. Recheck the old issue list, failure cases and final build. Hand off to WP07C/WP08 only when evidence covers all inventory rows.

These are suggested batches, not hard-coded new PRs. Change order based on actual evidence and dependencies, document why. Use one short-lived reviewable PR per bounded coherent game or compatible batch; all final product work eventually targets main after latest-base checks. Avoid overlapping active docs/registry/game files; use Just Games for deepening canonical modules, World for physical placement/quest changes. Have each implementation declare its actual mini-game platform impact (`changed - <id>` for each affected bounded game; shared platform changes get separate engineering ownership); this document alone changes no runtime.

For each game:
1. Record initial nine-check assessment, exact runtime paths, variants, current accepted behaviour, risk, expected play depth and improvement proposal. Select only justified changes. Prefer small scoped mechanics/art/UX decisions and implement unless a true gate is reached.
2. Preserve architecture, stable IDs, saves, existing available content and economy. Build and iterate using appropriate code/art tools. Validate actual interactive play in desktop and representative touch profiles; compare capture with Arcade reference; use automated unit and browser tests to prove critical outcomes. Explicitly distinguish simulated touch from physical hardware or human enjoyment.
3. Keep a draft PR for preview. Fix regressions and run targeted checks independently, never weaken assertions to get green. Add or retain meaningful test contracts covering difficulty/variants, authored target coverage and prior defects, normal entry, controls, outcome, reload and return. If a genuine runner failure occurs, investigate/retry only the failed relevant work when appropriate; do not repeatedly rerun a deterministic failure.
4. Record status and results in the ledger and each PR; carry autonomous work into the next independent game rather than waiting on a different game's visual review. Group concise playable previews (e.g. a batch of three games) with before/after, exact links and specific things to try. Seek human approval only for a genuine design choice, significant new mechanic or scope, material economy/progression/save/architecture change, required UX/playtest gate or production authorisation. Where visual review is required, **do not treat approval of the roadmap as acceptance of unplayed changes**. Do not repeatedly ask about established routine decisions; ask for combined review at natural batch checkpoints and explain the one decision that needs input. Default to child-first and no-pressure design.
5. After the relevant acceptance, finalise cumulative code, docs and test impact, make ready for review, run authoritative current-base CI and required immutable smoke. Merge only qualified changes through the actual release workflow and only with applicable approvals; no direct push or release bypass. Verify production if authorised. If main moves, refresh the branch and requalify. Never interfere with #432's active qualification or ongoing engineering work.

### Ledger template (durable in repo)

Create one portfolio ledger under `docs/work-packages/` (or use a clearly named current package companion) with one row per game and subrows for variants when needed. Keep the ledger accurate at meaningful checkpoints, not after every command.

| Stable ID, variants and entry locations | Baseline evidence / gaps | 1–9 status | Intended changes / content target | Owner / PR / exact preview | Test and play evidence | Remaining decisions / acceptance / release |
|---|---|---|---|---|---|---|
| Example (replace with actual entry) | screenshot + result + current main | Pass / Gap / Unverified / Not applicable with reason per criterion | concrete mechanics, art, levels or unchanged rationale | exact URLs and SHA | tests, playable scenarios, failures and rechecks | approved, still awaiting, or blocked |

A row passes only when every applicable criterion is verified; a game not yet played is **unverified**, not complete. Preserve separate device observation and technical CI records. Summarise the portfolio at the end: verified games/modes vs inventory, completed and remaining work, exceptions with owners, exact releases, evidence and remaining human checks. Record human approval based on what was actually viewed; report physical-tablet acceptance only if a physical tablet was used and its evidence is known. Final sign-off after integrated review belongs to WP19I/WP18H/WP17.

## Explicitly out of scope

New unrelated games, regions, books or businesses; new paid mechanisms; broad economy rewrite; replacing already accepted art mechanically; changing shared platform/CI rules just to bypass failures; test or save shortcuts that would misrepresent real player behaviour. Do not reopen WP07A merely because it is listed. No production deployment absent the corresponding authorisation, and no live save modification for testing. Preserve old Everhorn migration recovery route and its separate physical-device check.

## Project-chat starting instruction

> Continue Everhorn from the current integrated main and the approved WP07B work package. Read this entire work package and repository instructions. First verify current release/PR state, complete WP07B.0 and keep the portfolio ledger updated. Work through the actual inventory, one bounded game or compatible batch at a time, following all nine quality gates. Make routine reversible decisions and fixes autonomously, reuse existing accepted work and solve failures rather than asking me for each small decision. Give me grouped playable preview links at natural review checkpoints with clear choices only where my judgement is genuinely needed. Honour required human gates, current-head CI, separate merge/deploy authorisation and real-save safety. Do not begin new destinations or unrelated games. Keep going on independent eligible work when one item awaits review. Stop with a precise blocker if a gate genuinely cannot be resolved, and leave the repo ready for me to resume.
