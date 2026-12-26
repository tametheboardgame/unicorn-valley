---
id: VALLEY-WP07B-LEDGER
title: Released mini-game inventory and evidence
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Grouped visual and gameplay acceptance and separate release authority
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Evidence and baseline captures only. Verify each game on its own bounded branch.
---

# Everhorn · released mini-game ledger

[WP07B](VALLEY-WP07B-MINI-GAME-PORTFOLIO.md) · 26 December 2026 · Just Games owns game changes, World owns placement, progression and Adventure journeys. [Planning and inventory #434](https://github.com/tametheboardgame/unicorn-valley/pull/434). Player acceptance and production authorisation remain separate for every change.

## Baseline and evidence

- Main `379aa18283d65585b1aa90002140b35f774c10dd` (PR #431). [Immutable Everhorn build](https://bd6d5970.everhorn.pages.dev/) and [successful startup, save, reload and Continue](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51596562220). Local production build from #434 at 787e8cb differed only in planning files. Deployed and local index SHA-256 both `9a0975162e1f0b87facbf84ef5ac3103b7ffe6df589c174dacc0e31746642396`. No production saves used. Recheck on #432 integration. Preserve the old host and its outstanding native transfer test.
- Reconciled [catalogue](../../src/game/minigames/MiniGameCatalogue.ts), [manifest](../../src/game/scenes/SceneManifest.ts), [menu](../../src/game/scenes/JustGamesScene.ts), [launcher](../../src/game/minigames/MiniGameLauncher.ts), world interactions, [arcade map](../../src/game/world/StarlightArcadeMap.ts) and [Cup membership](../../src/game/racing/RaceHubCups.ts). 18 families. 17 visible on a fresh save. Critter Crossing follows the rescue. Nova is Adventure-only. Picture Hunt is inside Coral. Every listed game uses its existing session and caller.
- [Initial screens](wp07b/entries.webp) from isolated Chromium 140 at 1280 × 720. Fresh title → Just Games → visible cards → Play, without diagnostics. Read each pair left to right, top to bottom. Pond/Disc, Chess/Cake, Firefly/Coral, Crystalarium/Golf, Pearl/Reels, Claw/Puck, Billiards/Pulse, Darts/Maze. Check the full play surfaces as well as these entries. The lower four pairs are the released Arcade reference for legibility, depth, controls and feedback. Screens establish entry only.
- [Practice, lantern and reel variants](wp07b/modes.webp) and [all 16 racing menu starts](wp07b/race-launch.webp), in menu order. The racing sheet is 15 Cup events plus the finale. A second Canvas pass allowed late loads to finish. No finish claims based on a start screen. The four EF3.2 rescue and paid first-level browser cases passed on this build, including reload and one award. Levels 2–10 still need hands-on verification.
- Use **G** for reproduced gap, **U** for unverified or incomplete, **P** only for a fully evidenced pass. Order is 1 ordinary round/defects, 2 graphics, 3 adjustable challenge, 4 depth, 5 final regression, 6 teaching, 7 replay, 8 outcomes, 9 both routes. Child enjoyment and native device acceptance cannot be inferred from automated results. No WP07B game has final approval yet. All variants inherit the family’s unresolved checks unless separately recorded.

## Inventory and initial assessment

Scene names are relative to `src/game/activities/` unless prefixed by `scenes/`. Arcade means the downstairs Starlight Arcade plus free Just Games. All families include Just Games unless an exception is recorded.

| ID, world route and implementation | Modes, challenge and replay range | 1–9 | Baseline evidence, risk and concrete target |
|---|---|---|---|
| pond-leap · Rainbow Meadow → Rainbow Pond · PondLeapActivityScene | Five jumps, one fixed sequence. Reflection discovery changes presentation. | G G G G U G G U U | [Normal play](wp07b/pond-before.webp). Restart can carry a jump into the new round. Preserve unlimited classic retries. Reuse bounded course and timing options from #289, improve pond, target shape and feedback. |
| rainbow-disc · Meadow match and practice markers · RainbowDiscActivityScene | Match to two goals with Gentle / Standard / Challenge. Practice includes Target Range ×5, Passing Drill ×6, Rainbow Streak ×8. | U G U U U U U U U | Plain field and low separation in the help picker. Compare active lanes with the Arcade. Retain MG-WP6 timing, readable attack/defence and all drills. Check win, loss and restart for each route. |
| sunbeam-chess · village plaza · ChessPlazaActivityScene | Eight lessons, four puzzles, Coach and Friendly matches. Dandelion, Clover and Sunbeam opponents where offered. See below. | U U U U U U U U U | Four distinct Academy routes already exist. Check legibility of pieces, legal hints, promotion, checkmate, draw, undo and per-mode resume before changing MG-WP5. Keep learning records isolated. |
| wobbly-cake · Sunbeam Bakery table · MapleBakingActivityScene | Maple quest, repeat bake and sandbox. Sunshine, Moonflower, Rainbow with different measures. Mix, stack, ice, decorate. Berry dots / cloud puffs / sugar stars × sprinkles / swirl / ribbon. | U G U U U U U U U | Sparse emoji recipe cards. Check accuracy feedback at each station and whether the final cake reflects all choices. Preserve first quest, repeat ingredient fee, Wobble Score and single sale. |
| firefly-lantern · Whispering Woods lantern · scenes/FireflyLanternScene | Normal (Gentle, Classic, Swift, eight lights), Multicolour (three mistakes), Endless (12/24 milestones). | U G U U U U U U U | Bare dark field. Keep existing unlock, timing profiles and personal best. Verify non-colour cues, missed lights, selector access and one-handed play. |
| coral-beachcombing · Starlight Beach notebook · CoralBeachcombingActivityScene and CoralPictureHunt | Adventure landmark entries and ten pictures. Just Games practices pictures. Crab tracks, tidepool star and moon shell are rotating outcome records. | U U U U U U U U U | Inspect last target edges, hints, difficulty, next page, chapter wrap and practice isolation. Preserve two Shimmers per completed Adventure page including the first milestone once. WP08B owns illustration replacement. |
| crystalarium · Echo at Brook, Grotto altar and nursery routes · minigames/crystalarium/CrystalariumActivityScene | Adventure-only Opening Melody and Resonance Garden, five chapters/50 orders plus free play. Just Games Garden has its own board. | G U U U U U U U U | Reuse [#432 C24 evidence](https://github.com/tametheboardgame/unicorn-valley/pull/432) for confirmation, contrast, refund, fresh/advanced/legacy boards and drag reload. Baseline gap applies to pre-merge main. No redesign. Recheck integrated build and retain 5/15/45-minute tablet observations. |
| pearl-pitch · Arcade · PearlPitchScene | Five throws, drifting ring, centre/rim/miss scores 2/1/0. | U U U U U U U U U | Strong sight line. Play both input types. Check if one fixed path needs learner guidance or precision practice without altering score caps. |
| starlight-reels · Reel Gallery · StarlightReelsScene | Three physical cabinets, Easy / Medium / Hard. Each has its own receipt. Three stops, three scoring rows. | U U G U U U U U U | Different intervals alone do not prove meaningful mastery. Check all rows and stop strategies. Prefer teaching and accuracy feedback. Preserve existing awards, no new stakes. |
| cloud-claw · Skill Alley · CloudClawScene | Three drops among twelve toys, two rows of bears, stars and bunnies. | U U U U U U U U U | Strong themed layout. Verify swing, settling, grab bounds and recoverable misses. Check repeat play before adding patterns. |
| pier-puck · Arcade table · PierPuckScene | Player vs keeper to three, two tickets per actual goal. Touch pad and keyboard. | U U U U U U U U U | Inspect serve, rotation pause, own goals and keeper reach. Target fair novice and mastery routes. Test 0–3, 2–3 and win settlement. |
| tidepool-billiards · Table Games · TidepoolBilliardsScene | One rack, three targets, six pockets, eight shots, two tickets per ball. | U U U U U U U U U | Preserve physics and guide. Check alternate shots, scratches, power extremes, last-ball settle and whether a second layout is justified. |
| pier-pulse · Rhythm & Darts · PierPulseScene | 2, 3, 4 pads × Slow, Normal, Fast. Nine combinations. | U U U U U U U U U | Preserve selector and muted visual beat. Verify timing at both ends and mixed settings, note misses and ticket cap. Physical tablet latency remains separate. |
| lantern-darts · Rhythm & Darts · LanternDartsScene | Five darts. Lock angle then force. | U U U U U U U U U | Check novice understanding of both bars, partial/bull/miss, score and meaningful optional precision target. Keep scoring and input parity. |
| moonlight-maze · Maze Nook · MoonlightMazeScene | Moonflower Paths, Cloudberry Crossings, Midnight Labyrinth with time, shield and freeze. | U U U U U U U U U | Verify rescues and exit on every board, patrol fairness, expiry and retry. Retain larger future expansion outside this pass. |
| moonbeam-golf · upstairs, six green entrances · MoonbeamGolfScene and ui/MoonbeamGolf | Three solo lessons and skip. Solo or 2 through 10 local players, six holes. | U U U U U U U U U | Check all turns, last player, ties, aim and recovery. Preserve one Shimmer per group and zero tickets. Check resuming without another charge. |
| critter-crossing · Arcade after Dottie, Wiggle and Pipkin · CritterCrossingScene | Ten levels × six crossings. Paid progress through cleared + 1. All levels available in unlocked practice. | U U U U U U U U U | Verify pre/post rescue visibility, switches, stars, hints, missed star, final home, return, saved level and single award. No unlock shortcut. |
| rainbow-run-racing · four hubs and Grand Final Express · scenes/RaceScene, RiderTrialScene, NovaTutorialRaceScene, GrandFinalRaceScene | 16 Cup events including Nova, 15 also in Just Games, plus Valley Grand Final. Standard / Extra help where supported. | U U U U U U U U U | Validate each row below with original IDs, assists, trophies, records and no practice writes. Coordinate mobile readiness with #433. |

## Variant and route checks

- **Chess**. Rook Rays, Bishop Trails, Knight Jumps, Pawn Steps, Capture Carefully, Give Check, Escape Check, Checkmate. Puzzle Garden covers Treasure on A8, Knock on the King, King Escape, One-Move Sparkle. Check learning feedback, interrupted games and exit after the last item.
- **Coral**. Shell Cove, Tide Pools, Star Dunes, Moonlit Point. Pictures in order are A quiet morning, The kite picnic, Rock pool rescue, Pirate pudding party, The great duck race, Sunset surf school, Moonlight market, Disco dinosaurs, Visitors from space, The midnight beach festival.
- **Golf**. Practice Green, Shell Bend, Tide Gate, Driftwood Run, Star Bridge, Moonbeam Finish. Test first putt, drag, obstacle lessons, banking, moving gate, bumpers, water recovery and portals. Each upstairs approach leads to the shared round.
- **Critters**. Lily Pond, First Starlight, Twinkle Bend, Willow Run, Honey Falls, Fern Hollow, Moonlit Rapids, Aurora Reach, Comet Creek, Starfall Summit.
- **Arcade shared checks**. Verify each cabinet’s paid start, insufficient balance, resume, retry, leave and settlement alongside practice. One Shimmer per new paid cabinet round. Preserve receipt identity, ticket balance and exchange. Pier Fizz (11–16) and Moon Snacks (21–26) are world-only vending purchases. Check code, jam, release and Bag delivery alongside the rotating prize counter. These have no separate score, round or sandbox. Quest rescues, collecting landmarks, Bakery resale, travel, the creator, decorating and the reader stay with their world or Story House owners.

| Event set | Ordinary route and each event to check | Evidence still required |
|---|---|---|
| Meadow | Rainbow Run entry → Nova’s first run (Adventure only), Sunrise Sprint, Petal Parade, Meadow Ribbon Trail | Tutorial credit, race and trail gates, older records |
| Crystal | Crystal Cup → Crystal Cascade, Brook Bridge Run, Grotto Glow Sprint, Crystal Lantern Trail | Hub return, roster and trophy continuity |
| Woods | Whispering Woods Cup → Mooncap Trail, Mossy Hollow Dash, Glowfern Sprint, Firefly Lantern Trail | Mooncap legacy record, trail touch release |
| Beach | Beach Cup → Shoreline Surge, Star Dunes Dash, Tide Pool Surf, Moonlit Point Surf | Two land courses and two surf courses. Check tricks, assistance and standings |
| Finale | Qualify by finishing all 16. Express → venue → gallop, surf, kart → ceremony and return. Practice via Just Games | Leg transitions, replay, existing bests, winner trophy, 30/15/8 rewards and no duplicate grant |

## Ranked findings and handoff

1. **Pond restart, functional**. Fresh title → Just Games → Lily Pad Leap → Play. Hit the first target then press Restart about 120 ms into the 520 ms jump. The outstanding tween advances the reset run to pad two. Reproduced in Chromium Canvas. A separate uninterrupted five-hit crossing displayed Perfect Crossing, returned to the selected game and left the Adventure slot empty. The original art hides pad highlights under the green ellipses and the cue depends on green. Reuse the tested design material from deferred [#289 at 15a6e77](https://github.com/tametheboardgame/unicorn-valley/pull/289) selectively. Preserve the first run and Meadow reflection. No shared diagnostic timing override or wholesale merge.
2. **World graphics and learning**. Assess Cake and Firefly full loops alongside Pond. Disc and Chess already have authored teaching paths. Check active play before choosing further work. Compare before/after at the same scale and on touch, reduced motion and sound off.
3. **Arcade and racing**. Reuse shipped visuals where they work. Test score/charge isolation before optional variation. Prioritise the fixed-path, single-rack and speed-only cases. Retain #433 ownership of the mobile readiness check and #432 ownership of C24. Keep WP07C/WP08 and physical acceptance distinct.

Do not promote #434 while the #432 qualification is live. [Draft #426](https://github.com/tametheboardgame/unicorn-valley/pull/426) is reconciled in the [Valley sequence](../R6.5-VALLEY-STORY-AND-COMPLETION-ROADMAP.md) and UV-D034. Leave its historical pointer files behind. Refresh against live main before final qualification. This ledger is the shared inventory. Record ongoing game details in the bounded package and fold them back here at the next checkpoint.
