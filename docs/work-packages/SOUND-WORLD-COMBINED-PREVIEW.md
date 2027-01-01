---
id: SOUND-WORLD-COMBINED-PREVIEW
title: Combined graphics and audio preview
status: in_progress
autonomy: amber
depends_on: [SOUND-03]
parallel_safe: true
human_gate: Combined owner listening and visual acceptance plus protected exact-head qualification before production.
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Combined world and sound snapshot, real traversal and scene transitions, audio and graphics integration, save isolation and performance.
---

# Everhorn combined World and sound preview

**Owner decision (1 January 2027):** Keep the accepted sound preview out of production while the full World graphics upgrade proceeds. Develop and listen on a copy of the latest World art, then qualify one combined release. No production change is authorised by this document.

## Integration snapshots

- Graphics: WP08B #457 at `1ba4574fab549261e89bb240d1870a1c6af37330` includes WP08A #453 at `53ef0f1d275af4b2e82e2e12a693ba165796f23a`.
- Sound: SOUND-02–04 #476 at `25c5b76ab4a951e12dfafecf086990d1a78b14fa`, with the owner's accepted sustained crystal resonance.
- Live baseline: `d55b09be20498f00a9ccac308e08be0aaa60fb42`, approved SOUND-01 and current Story House remain live.
- Common ancestor: `cd53762fcba41637513f64201dd704856dd32d91`.

Use an independent combined preview branch and keep the original two workstreams open and independently reviewable. Incorporate later graphics snapshots by normal three-way merge (never replace the graphics branch with a stale audio copy); record each exact source head. No force pushes, main changes, or merge of the preview-only component PRs. Resolve shared-path conflicts preserving both validated behaviour and new visuals. The initial merge reconciles the Grotto's new artwork and note reward-audio guard, and the shared chunk rule for both scene lifecycle and Crystal Brook spatial map. All previously approved audio remains.

Continue movement/environment and mini-game audio in the combined candidate, and test actual World and Just Games entries without changing rewards, saves, scene/quest progression, tuned Crystalarium and Pier Pulse rhythm. Use local authored original assets only under existing confirmed provider allowances, no purchases/overage, no automatic retry charges. Independent Story House releases can continue on main; refresh their tip into the combined branch before publishing. Test native device views, real route audio/visuals, timing, saves, performance and protected full CI on one exact final tree. The owner must approve the combined release separately. 

## Movement, world interaction and activity asset batch

18 short original non-musical ElevenLabs `eleven_text_to_sound_v2` effects were generated in a single bounded run, [53170320639](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53170320639), with explicit durations (0.5–0.7s source requests; forecast 390 included credits at 40 credits/s) and no retry. All 18 completed. The included-allowance guard reserved headroom; no purchase or top-up. Model, path, source and mastered SHA-256, decoded duration, sample peak, RMS and file size are recorded in [qualified asset manifest](SOUND-WORLD-INTERACTION-ASSETS.json). Local mono 48 kHz MP3 masters were trimmed/faded for short actions, gain-normalised and re-decoded. Longest activity cue 0.655s; hoof cues 0.245–0.32s, each with a separate surface sound and bounded playback. All decoded peaks below 0.80. Account data and raw private masters are excluded.

The world branch now includes distance-based hoof sound on actual player motion (grass, stone, wood, sand), not keyboard state alone; short cadence and mute/scene handling. Fountain, village chime, slide, seesaw, climb and bench are bound by their canonical interactions. Activities use distinct collision, goal/pocket, reel/dispense, claw, golf strike, maze/bridge, baking action and result cues, with exact authored catalogue entries. No changes to game logic, score, reward or progression; the existing Crystalarium and rhythm-game sounds remain intact. No paid music work was included. See actual native tests for qualified coverage; listening remains an owner decision.

Initial combined tree passed TypeScript, architecture (786 files), 107 verification policies, build, static smoke and unchanged performance budgets before additional sound changes. Expanded local combined suite passed 1,412 unit tests (234 suites). Actual integrated Grotto quest entered through Brook and passed its note/reward/replay test in 58.7 seconds on the new graphics. Independent authored activity browser checks passed billiards (final gain 22.1s), reels (31.5s), paid and invalid vending (60s), claw and first baking measure, plus all eight activity MP3s decoded in the browser. Other activity routes remain owner-listening checks. Full exact combined CI and approval are still required before production.

## Quest voice follow-up pass

The owner's 17:46 request authorises continuation within the combined draft without waiting for listening feedback; production remains held. Nineteen new original recordings extend Willow, Nova and Ripple's actual registered quest phases (including already-prepared Willow, separate first/other Nova results and Ripple's return), twenty exact local bindings without touching the approved introductions or narrative logic. See [voice manifest](SOUND-VOICE-QUEST-FOLLOWUP-ASSETS.json) and [SOUND-04](SOUND-04-CHARACTER-VOICES.md). Current catalogue: 83 original game MP3s. Pip and Pebble retain their existing optional-audio coverage, no unverified recast. Native quest conversation qualification passed eight routes (five new, three existing); one Pebble text-only skip. Seven focused binding tests, 107 policies, typecheck/build/architecture/static smoke and strict performance gates passed (557.0/560 KiB initial, 111/112 JavaScript chunks). Human listening and protected exact combined CI remain distinct.

Additional native follow-up: boardwalk vs sand and Cottage wood movement qualified; Splash now has a distinct authored side-pocket interaction, and the test proves one real playing water cue without affecting Make a Wish. Moonbeam Mini Golf's real free-practice lobby/putt plays the authored strike and leaves Adventure untouched. The two initial native golf failures were traced to zero-size text in the local headless font configuration, corrected solely in the test environment and retested with unchanged assertions.

The growing voice script registry is now demand-loaded when registered dialogue actually opens, without delaying captions or replaying a skipped line; the audio catalogue stays in a pre-existing startup core chunk. The exact combined route-fix build meets unchanged startup (555.0/560 KiB) and chunk (112/112) limits. This is a preparation for later cast coverage, not a change to accepted recordings or the story.

The final lazy-route integrated native run passed 10 cases, including the approved Pip line and all eight existing cast routes plus a blocked cold import/advance/cancel test; one Pebble skip. No stale voice played.

Marigold's Picnic and Lumi's Starwell additionally receive 14 provisional stock-voice recordings: the prerequisite conversation, real prompt, three distinct choices and their exact follow-ups, and the Woods intro and return. The catalogue now contains 97 MP3s; this new cast is solely a preview audition and preserves the original scripts and save/quest effects. See [manifest](SOUND-VOICE-PICNIC-STARWELL-ASSETS.json).

Final cast native tests passed all five new real paths (Marigold prerequisite, three distinct theme choices, Lumi Starwell), and strict final combined performance remains within 555.2/560 KiB and 112/112 chunks. The Marigold/Lumi audition can be reviewed with the 19 follow-up clips, 18 previous new effects, interaction fix and lazy voice cancellation on one independent preview; no production authorization inferred.

### Returning friends and cottage visits

Ten additional Willow/Nova authored clips are now bound to all remaining registered lines for these two characters, including real optional visits following friendship/story conditions. The visitor manager uses the shared exact lazy resolver; closing, advance and scene cleanup cancel speech. Native Willow and Nova visits passed (two lines each), and the exact binding unit checks verify all 33 registered lines. The existing owner-approved cast remains intact. Pebble is still text-only following the unavailable stock voice response.

### Pip complete authored pack

All 22 non-diagnostic registered Pip lines (including the accepted original welcome) and ten fixed quest handoffs have authored audio. The new 31 clips use the original deterministic same-day cast selector and corrected pacing, continuity-supported by an actual new line compared with both original pilot voices. Frozen short conversations match the exact speaker and caption, never arbitrary text. The original welcome recording remains unchanged.

All 31 Pip media files (plus untouched original welcome) are locally catalogued and decoded. All three actual native Pip routes passed, including the short Sunbeam handoff with a story-consistent fixture; exact audio/caption cancellation verified. The initial fixture was corrected rather than weakening modality or speaker assertions. Core cast and Pip checks now cover all 33 Willow/Nova and 22 non-diagnostic Pip registered lines, plus 10 fixed short handoffs.

### First resident batch

Forty-eight new, mastered original clips: Pebble's seven registered lines, Echo's 22 fixed dialogue lines, Maple's ten and Tansy's nine. Distinct vetted public-stock candidates, source-caption and speaker checks, verified character/resident aliases. Earlier accepted voices, music and adventure state remain unchanged.

Local resident QA passed all four actual native quest-introduction routes and the existing complete Grotto note sequence; 1,424 units, 107 policy tests, architecture and project contract passed. Startup budget 556.4/560 KiB, 112/112 JS chunks, largest lazy 31.7/32 KiB. Prior remote full CI reported a marginal Crystal Brook settled-frame miss, a Wiggle arrival wait, and cumulative timeouts on Picnic Hill and Windmill. The combined draft now checks Brook persistent visuals immediately on committed saves with a bounded 100 ms fallback instead of decoding saved progress on every frame. Targeted read-only diagnostics preserve the same actual coordinates, names, visibility/count, interactive hit projection and assertions while avoiding full-scene serialization during polling. Local performance sampling on this heavily loaded cloud executor timed out before its initial baseline, and the Wiggle journey exceeded its existing overall budget before the final arrival check. No thresholds were relaxed; exact-head remote requalification is required. No production release.

### Overnight resident coverage, batch 2

57 additional local clips for Fern, Coral, Skipper, Breeze and Quill, bringing the audio catalogue to 243 files. Exact fixed dialogue/choice and scoped non-modal feedback preserve the original captions and quest progression. Voice metadata is independently lazy loaded; startup and chunk budgets remain unchanged and pass. See SOUND-04 and SOUND-VOICE-RESIDENT-BATCH2-ASSETS.json. No new full music tracks, no production deployment; original graphics and sound streams remain untouched.

### Overnight resident coverage, batch 3

43 additional original voice recordings for seven named characters; catalogue now 286 MP3 files. Actual Bakery, Twinkle & Thread and Hornsmith conversation tests pass. Existing music and release separation unchanged.

### Overnight resident coverage, batch 4

46 further supporting resident recordings bring total new resident-pack clips to 194 and the local catalogue to 332. Real Sunny, Facet and Shellby race hub introduction and cancellation contracts passed. Existing clip aliases avoid new generation for identical authored Meadow/Arcade captions. No change to music, rewards or production.

### Final overnight fixed dialogue and effects

Original speech expanded by 279 clips during this overnight pass (31 Pip, 10 core, 194 resident pack, 44 remaining fixed captions; see SOUND-04). All new files mastered locally. Fixed exact captions only; changing player-specific or numeric values are not spoken unless they match an authored asset. New SFX include Crystalarium successful saved actions, surf and kart events, Luma hatch and the Grand Final Express departure; additional physical mini-game feedback uses already qualified short effects. See SOUND-08 and asset manifests. No new full music tracks. Intentionally preview only: graphics and audio release decisions remain separate from ongoing Story House releases.

### Overnight browser-fixture follow-up

Full Chromium run 53197557785 exposed two browser-test input/loading races, not missing audio. The Willow cottage screenshot shows the exact last caption with Done still visible after an instantaneous synthetic key press; Phaser clears the pending key-down state on key-up. The same real Willow/Nova dialogue steps now hold E for 120 ms, retaining the exact audio, caption, previous-clip cancellation and final-close assertions. The Luma screenshot shows the actual hatch scene entering after an active-scene polling gap. The test now awaits the asynchronous diagnostic start and keeps polling the named visible reveal across that gap, with the original timeout and one-clip/playback/cancellation assertions unchanged. All three affected native cases passed locally. No runtime or audio asset change, no looser performance threshold.
