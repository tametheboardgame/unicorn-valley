---
id: SOUND-03
title: Semantic event effects and first authored SFX batch
status: in_progress
autonomy: amber
depends_on: [SOUND-01]
parallel_safe: true
human_gate: Consolidated owner preview acceptance and protected exact-head qualification before production.
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Shared semantic reward owner and coalescing, authored local effect catalogue, fallback, dialogue/voice overlap, channel settings and visibility, real race countdown and go effects without altering gameplay timing.
---

# SOUND-03 · Semantic event effects

The first integrated effects batch is intentionally limited to shared semantic actions, not changes to world art, mini-game code, saves, reward quantities, race controls or timing.

## Shared owner and playback changes

- `AudioWorldManager` is now the sole semantic audio subscriber for ITEM_COLLECTED, SHIMMER_REWARDED, DISCOVERY_UNLOCKED and QUEST_COMPLETED. Presentation-only RewardFeedback retains the visual suppression and notification behaviour but does not replay a second cue.
- Older direct scene requests are paired with the opposite-origin semantic event within 120ms by the common audio owner, rather than throttling two separate event-origin rewards or independent direct actions. Different cue types and direct race timing cues are not coalesced.
- Existing collect, discovery, Pip arrival, UI and back cues remain intact. New authored catalogue bindings activate only for exact local IDs and paths; missing cues retain the existing procedural fallback. An unvoiced dialogue gets the brief authored acknowledgement; a voiced line suppresses or cancels only that acknowledgement.
- Active effects respond to master/effects levels and channel disable/zero, global mute, hidden tab, and intentional cancellation without creating an erroneous fallback. Audio remains demand-loaded; there are no provider calls at player time.

## Authentic asset intake (1 January 2027)

Seven qualified original ElevenLabs short effect clips from the bounded owner-authorised provider batch were normalised, decoded and added to `public/audio/sfx/world/`. Integration independently confirmed the exact media byte count and SHA-256. No other provider, purchase, top-up, overage or fake media file was introduced. The first batch stopped before four race calls; a separate bounded batch generated the four previously unattempted race cues (jump, boost, impact and finish). These now have qualified local assets; no successful generation was repeated.

| File | Duration (s) | Integrated LUFS¹ | True peak dBTP | Bytes | SHA-256 |
|---|---:|---:|---:|---:|---|
| `decoration.mp3` | 0.836 | -25.6 | -2.2 | 6,939 | `52541dd2f477c7fb9b7c166bf6de009317e63ee9f1666d2d3f46e14123efe422` |
| `dialogue.mp3` | 0.366 | -70.0 | -10.9 | 3,177 | `135feb3341cd898a1ef35554075efe640c186535d2ef2b544162ba1b3419a09c` |
| `door.mp3` | 0.836 | -27.5 | -1.4 | 6,939 | `c262333e92067d0d79bcf1cdc6a6bd512517a70d1fdb8e5af2f4e9dab03f3913` |
| `friendship.mp3` | 0.914 | -21.8 | -8.7 | 7,566 | `396da07ff3ad8979085f9f8483b653c2ee937721dcc5300e2da18b207e739954` |
| `quest-complete.mp3` | 1.306 | -20.6 | -7.6 | 10,700 | `efbcaaaed4f13d060c0ab86bf4478ea336d54abe5f113b2a2fbefc300abc66c6` |
| `race-countdown.mp3` | 0.131 | -70.0 | -8.8 | 1,296 | `b7b2f004e5ff7d3dd82ec7776bd37d20d0e3da7fc96dd39628afe4ee6e7009cb` |
| `race-go.mp3` | 0.287 | -70.0 | -5.5 | 2,550 | `7799021427bdc43fa5679ca31aa164afd465087db34b8618f290dec42c948617` |

| `race-boost.mp3` | 0.836 | -20.4 | -4.7 | 6,939 | `cd076815b7030a718cab88ebe42b6dece0d8dad8c28c1e6011b2ce810a6dbcd4` |
| `race-finish.mp3` | 1.306 | -22.8 | -9.1 | 10,700 | `cbb793cca43611e46ffab32066c1a0f02021db30cdaa9474885b1b746b3fe51e` |
| `race-impact.mp3` | 0.522 | -22.6 | -5.1 | 4,431 | `043eee14707b7e9d735add0c8c622616bc0318548985b684294495a910507c54` |
| `race-jump.mp3` | 0.627 | -20.4 | -2.6 | 5,267 | `0677b91c092b750e356a95ac6d0df47867823f492ce3b86a7a92b497cc885787` |

¹ Very short clips can report the meter's gated -70.0 LUFS floor despite a valid true peak and nonzero decoded duration. This is not a claim of silence or an actual loudness judgement. Countdown and GO are deliberately much shorter than the existing 620ms countdown intervals; sounds do not change gameplay timing. Actual player-ear acceptance remains open.

## Remaining coverage after this batch

Footsteps by actual surface/movement, fountain/chime/playground interaction effects, individual arcade actions and selected racing discipline clips remain a later semantic pass. Crystalarium tuned resonances and Pier Pulse rhythm timing are unchanged. These omissions must not be presented as completed authored coverage.

## Combined local qualification

SOUND-02 and SOUND-03 engineering were three-way combined from the same exact reviewed base `40580363af78839f8464b2c11742fab652e69b21`; only shared-file imports conflicted, both implementations and tests remain present. The expanded generated catalogue contains 34 local MP3 files (20 prior + 14 new). Forty-nine focused unit tests, TypeScript, architecture boundary checks (754 game files), full production build, static smoke, and unchanged performance limits passed: 545.3/560 KiB startup gzip, 112/112 JavaScript chunks and 31.4/32 KiB largest lazy chunk. Native authored playback also passed: all seven SFX decoded through the actual browser AudioContext, with countdown and GO below 300ms and 350ms respectively; real Cottage entry played the door cue exactly once, a regular race played three short countdowns followed by one GO without duplication, and a globally muted repeat did not create more effects. The prior Glade spatial and Pip voice cancellation regressions and both new world ambience route contracts passed with actual assets (five native Chromium tests, 1.9 minutes total). This is technical qualification only, not owner listening approval or a production merge.

## Combined 26-asset candidate qualification

Seven world ambience, eleven semantic SFX and eight optional registered character lines are integrated into the 46-file local catalogue. The revised native SOUND-03 test checks all eleven exact media paths and decodes every effect in the real AudioContext, preserves duration bounds for countdown and GO, and confirms real door, countdown/GO and muted replay contract. The full combined bundle passed seven browser tests (one deliberate Pebble skip), 50 focused unit tests, TypeScript/build/static smoke, architecture and performance at 546.5/560 KiB startup, 112/112 chunks. Native playback does not establish aesthetic or owner approval.

## Owner-listening revision (candidate follow-up)

Retain the eleven qualified original clips in the local catalogue for provenance, but replace playback of the countdown and GO MP3s with native short single-frequency, click-free beeps (740 Hz / 130ms and 1040 Hz / 230ms). Standard and Nova race cues keep their original update timing; the Grand Final now emits a beep at each existing countdown index and a GO cue at zero, without advancing the countdown or simulation sooner.

Only an explicitly confirmed first-place finish plays a new original, two-stage synthesized triumph effect, with a 1.11-second decay and sparkle partial. Other confirmed positions and unavailable rank retain the existing authored race-finish cue. Standard, Nova and Grand Final paths use the actual computed rank rather than a display fallback; no reward, standing, result, podium or save policy is changed.

The three playable Grotto crystals now map their exact interaction IDs to distinctive low, bright and bell pitches. This is world Grotto interaction feedback, not a change to Crystalarium tuning, quest sequence, movement or progress. Tones and finish cue share normal effects/master-volume, mute and hidden-tab cancellation; timing-sensitive sounds are not queued for late replay after a suspended context. No new external generation or media is required. Sound character remains subject to owner listening in the consolidated revised preview.

Revision qualification: four synthesized-cue unit contracts (confirmed first/other/missing rank, beep/GO separation, distinct crystal pitch mapping and timed mute lifecycle) and real native Chromium door, exactly three countdown beeps, one GO, three individual Grotto crystal taps and muted replay passed within the original 75-second test gate (39.1 seconds). A separate actual Grand Final result route using the existing dev-gated preview-place fixture confirmed first dispatches exclusively the synthesized triumph while second dispatches exactly one ordinary authored finish, without new sound-injection diagnostics. This is qualification of event behaviour, not an owner approval of the artistic effect.

## Second owner-listening revision: Nova's first run and an active Grotto solve

The previous browser evidence exercised the generic race and an inactive Grotto route, not the two specific first-time Adventure paths the owner used. The Nova tutorial had old generic UI/collect effects for its actual obstacle and boost events, and no effect for an accepted jump. Its first race now plays the same semantic impact, boost and accepted jump cues as the ordinary course. Authored race action and ordinary finish clips use the existing master and effects settings without the extra 0.68 generic-cue attenuation (about +3.35 dB at the same settings); volume changes continue to update active clips. Countdown, rank-conditioned synthesized result, all race timing, input mechanics, scoring and save rules remain unchanged.

In the active Echo crystal-song quest, playing a new note first requested its synthesized pitch, then emitted normal discovery/reward events. Generic discovery and collect audio competed with the new note. The actual note mutation now scopes suppression to those synchronous competing reward **sounds only**; the quest events, discovery/inventory rewards, visuals, progression and save still run as before. The bell's final completion reward sound is also suppressed during that same action so the bell can be heard. Outside the crystal callback, normal reward sounds remain unchanged. Crystal pitches retain their distinct fundamentals and now have stronger partials and a longer sustain/decay to stand out against cavern ambience and music. No new media, user charges or music replacements were introduced.

Second revision qualification: an active Echo quest at its canonical step 3 entered through the actual Brook gate. Native Chromium confirmed music/cavern loop playback, low and bell via pointer and bright via keyboard, exactly the intended two frequencies per note with zero competing legacy audio, each saved discovery, completed quest, one earned Echo Crystal Chime and no duplicate reward when replaying the bell (39.1s). Nova's first Adventure race was entered from Continue through the Meadow hub, its actual NPC dialogue and gate, then driven via real ArrowRight/Space input. Native playback confirmed three countdown beeps, one GO, accepted jump, actual hurdle impact and boost, music, and the distinct finish for the actual position while the opposite cue was absent; the race record/unlock remained correct. This local run used extended software-rendered setup/race wait windows only; the committed CI contract retains the pre-existing limits. Owner listening is pending.

## Third owner-listening revision: sustained crystal resonance

The owner described the earlier crystal sounds as guitar-like plucks. Each Grotto tap now produces a 5.2–5.4 second ringing resonance with a soft 65ms onset, an audible sustained body, natural decay, a higher overtone and a closely detuned fundamental for slow shimmering beats. The three distinct pitches and reward-audio isolation remain unchanged. Different crystals may ring together; repeating the same crystal crossfades its previous resonance over 40ms to avoid stacking. The crystal-only maximum mix gain retains headroom even when all three are triggered together; normal settings and race cues remain unchanged. Mute/hidden-tab cancellation still applies to every partial.

Actual Chromium OfflineAudioContext rendering of the production synthesis at default effects gain measured RMS 0.075–0.078 at 2.2 seconds and 0.030–0.039 at 3.5 seconds (not merely a nominal scheduled duration), and silence by 5.8 seconds. All three simultaneously at maximum effects/master settings produced sample peak 0.706. The unit contracts cover the long envelope, distinct frequencies, retrigger ownership and mute. No new media or provider charges; owner audition remains the release gate.
