---
id: SOUND-07-ACTIVITY-AUDIO
title: Activity sound effect coverage
status: in_progress
autonomy: amber
depends_on: [SOUND-03]
parallel_safe: true
human_gate: Combined owner listening and visual acceptance plus protected exact-head qualification before production.
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Collision, accepted actions, completion feedback, real activity playback, mute and reward isolation.
---

# SOUND activity interaction coverage

Candidate expansion of the separately accepted #476 sound foundation. Production stays untouched; this work is for the combined graphics and sound preview. No new music, scene art, reward policy, Pier Pulse chart/sample or Crystalarium tuned resonance is changed.

## Event-to-cue map

All eight short, original ElevenLabs effects are fetched only on a matching successful/physical event. They use the existing user effects/master controls, mute and hidden-tab handling, and optional exact catalogue bindings. No requests to any provider occur at play time.

| Cue | Real event (not a generic click) |
|---|---|
| table-tap | Pier Puck: actual mallet/rail impulse, only if not simultaneously scoring; Tidepool Billiards: accepted cue strike, physical ball or rail contact. Physics runs unchanged at fixed 120 Hz; rapid contacts coalesce at 120 ms, never rounded into additional gameplay. |
| table-score | Actual puck goal (both sides), coloured billiards pocket, claw toy physically caught before the final attempt, golf hole. |
| mechanical-spin | Each reel stop, except a matching final result uses the success cue; validated vending dispense, including a later jam, not invalid/insufficient code. |
| claw-grab | Claw jaw actually closes during the accepted attempt, including a miss. |
| golf-strike | Real accepted putt with nonzero power; not a blocked repeat, camera/aim movement or navigation. |
| puzzle-step | Successful maze pickup or critter collection; Critter Crossing bridge placement/removal (replaces generic UI). |
| craft-action | Maple's ingredient commit, finished mixing, accepted layer placement, completed icing, real topping selection. No per-frame stir/drags/hover sound. |
| activity-success | Positive completed reels, billiards and claw results; maze level completion; successful Critter Crossing trip; paid vending result; completed baking round. |

The marked gameplay hit targets suppress a second old pointer chime. Menus and other games keep existing UI feedback. Paid/free practice and Adventure use the same sound dispatcher, with no extra save or currency mutation.

## Original asset intake

All eight generated in the root-authorised bounded batch on first attempt; no duplicate call or additional purchase. Normalized MP3 files and exact asset SHA-256 follow.

| File | Duration s | Peak | RMS | Bytes | SHA-256 |
|---|---:|---:|---:|---:|---|
| `activity-success.mp3` | 0.655 | 0.613 | 0.058 | 8,684 | `2493c673734aa303cacb5b4aeab726f921043fcfc67c9ea4fd406963f474119a` |
| `claw-grab.mp3` | 0.290 | 0.720 | 0.069 | 4,364 | `69d6a6ad958e6e99c4687460e735ff0dd55674af8ed79d72d7dad2db8387d4d0` |
| `craft-action.mp3` | 0.310 | 0.678 | 0.098 | 4,364 | `1362d619c2215fe8b069942a6e9d5f345b7e3f31c8bbfbd06279db00c515d800` |
| `golf-strike.mp3` | 0.135 | 0.454 | 0.109 | 2,348 | `8731c45d75c89ea87dce4ace66cff88713831cc49fe711e39db5657a6f18f6ad` |
| `mechanical-spin.mp3` | 0.480 | 0.638 | 0.057 | 6,380 | `a4b0a1cef65b409042792591595bd697f02944c00fdb034af33ffd1b3460f755` |
| `puzzle-step.mp3` | 0.305 | 0.663 | 0.053 | 4,364 | `4ffccb4f4858afa11773e252cc6c875948550c4aaaa1195347650a5a9f9a261c` |
| `table-score.mp3` | 0.255 | 0.667 | 0.080 | 3,788 | `e3801e9ef17c7c207064a920be1350a32ae8d7f18917fedceb86a7978616c59e` |
| `table-tap.mp3` | 0.215 | 0.673 | 0.041 | 3,212 | `221699349cc0fa9aae051b22df3014a6f29ad9f9db82d0af6ce0132e38b7e04b` |

## Owner listening checklist

1. Just Games → Pier Puck: move silently, hit/bank the puck, compare the goal sound; pause/resume and replay.
2. Tidepool Billiards → Harbour: straight shot, ball contacts, a coloured ball into a pocket. Failed/repeated shot while balls move must not create an extra cue.
3. Starlight Reels: stop each reel with touch or S; match a final row and listen for the result (not two stacked effects).
4. Cloud Claw: drop over a toy and over an empty spot; hear the closure, and the collection cue only on a catch.
5. Moonlight Maze: movement itself stays quiet; collect a critter/power-up, get everyone home. Critter Crossing (unlocked): change a bridge, send your friend across and compare safe vs wrong route.
6. Moonbeam Mini Golf: try a low-power/blocked shot, a real putt and a hole.
7. Adventure Arcade: enter an invalid vending code (no dispense sound); valid stock animates, purchase success only when tickets are actually spent; a jam has no success cue or charge.
8. Maple's Wobbly Cake: hold/release each ingredient, finish mixing, place/retry layers, complete icing, choose topping and bake. Only committed stations make their event cue.
9. Mute globally, disable Effects, test music separately, rotate/tablet input and leave a game. Native audio technical qualification is not a substitution for the owner's listening approval.

## Technical qualification

Standalone accepted #476 base plus these changes and the eight actual local assets passed build/TypeScript, architecture boundaries (758 game files), unchanged 112-chunk startup policy (547.7/560 KiB gzip, largest lazy 31.7/32 KiB) and static smoke. The existing arcade/gameplay rules and audio contracts passed 82 tests across nine focused files, including exact asset mapping, real physical contacts, 120 ms contact throttling, activity-only .9 gain, live independent gain changes, stop on Effects OFF and no alteration to race/UI levels. Final activity gain produces 0.558 default element volume; the highest measured source peak 0.72 yields a maximum single clip peak about 0.40 before the music mix.

Three real authored native browser routes passed: Harbour Billiards real strike and coloured pocket (26.0s); Starlight Reels touch and keyboard stops, no generic overlap, mute with no replay and no Adventure save (31.5s); Adventure Beach→Arcade→Vending real invalid code (no dispense) and valid Apple Pop purchase (no generic overlap, actual 7→4 ticket debit, inventory +1, Shimmer balance unchanged; approximately 60s). This establishes those routes' audio behavior; the remaining owner-listening checks above must not be represented as individually passed native playback. A standalone deterministic Chromium decoder fetched all eight exact local MP3 paths and verified playback durations in 860ms; the strict catalogue/decode gate requires those files to remain present in the combined candidate. Additional local diagnostics under the final .9 gain also passed real Cloud Claw jaw closure once/no generic duplicate/no Adventure save (34.0s) and real Wobbly Cake first ingredient commit once/no save (30.2s). Golf diagnostic never reached the game because its card was not on the tested catalogue page; its owner-listening route remains outstanding. The extra diagnostics are not committed release tests.

## Moonbeam follow-up

The actual Just Games third carousel page, Moonbeam Mini Golf lobby, solo practice and committed Space putt were qualified with native Chromium audio. The score changed from Strokes 0 to 1, the authored golf-strike cue played, and exiting left Adventure save absent. Earlier local failure was zero-height text caused by the headless environment's system font selection (a standalone HTML paragraph and canvas measurement also rendered zero height/advance); a local-only TTF Fontconfig selection restored real rendering, and the unchanged visible-text and putt assertions passed. No application font or gameplay logic changed.
