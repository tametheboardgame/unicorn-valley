---
id: SOUND-08-CRYSTAL-RACE-ACTIVITY-EFFECTS
title: Crystalarium, Grand Final and remaining activity effects
status: in_progress
autonomy: amber
depends_on: [SOUND-03, SOUND-07-ACTIVITY-AUDIO]
parallel_safe: true
human_gate: Consolidated combined-preview review and protected exact-head CI before production.
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Accepted save and physics action cues, local and global mute, no stale sound, world-travel and remaining activity feedback.
---

# SOUND-08 · Crystalarium, Grand Final and remaining activity audio

Scope: original local authored SFX, current combined World/audio draft only. No music or save/economy/physics changes.

- Six distinct Crystalarium texture effects: grow, refill, confirmed Brook Wash, polish, shelf and merge/offering. Ordinary rejected actions, selection, first wash confirmation, cancelled drag and failed saves never emit them. Actual successful save precedes feedback. Existing tuned resonance tones remain, with local quiet and independent global SFX mute; only this activity's effects stop on quiet/exit.
- Surf trick land/miss has splash feedback; Grand Final actual player state transitions request jump, impact, boost, splash and wet kart skid. Rival sounds, repeated idle frames and discipline reset never emit extra cues. Pause/exit stop the new local effects.
- Luma's hatch reveal has one original creature chirrup; the valid Grand Final Express scene starts with an original short steam departure effect. They are distinct from speech or music, and stop with the scene.
- Reused existing local activity sounds for real Lantern Darts scoring/landing, Pearl Pitch scoring or splash, Pond Leap accepted flight and results, Coral valid finds and completed page, Rainbow Disc catch/goal, accepted chess moves and correct Firefly catch/completed activity. No sounds added for rejected actions or arbitrary static menu focus. Existing score, rewards, physics and completion semantics unchanged.

[9 effect manifest](SOUND-CRYSTAL-RACE-EFFECTS-ASSETS.json), [train effect](SOUND-TRAIN-DEPARTURE-ASSET.json). Generated only once per script in bounded authorized [53193058945](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53193058945) and [53194565017](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53194565017); one original local mastering correction addressed lossy codec peak overshoot, without another provider call. Nine effects: 0.504–1.392s and decoded true peak no higher than -2.64 dBTP; train 1.8s and -19.46 LUFS, -12.34 dBTP. New effects are optional local bindings with no fallback tone if an asset is absent.

Local focused qualification: 18/18 ActivityAudio and GrandFinalRun contract tests, actual original C20 potion/wash regression 2/2 and four new SOUND-08 native contracts passed (saved growth/refill/confirmed wash, no rejected/armed sound and local/global mute; real Grand Final player jump; Luma hatch reveal; decoded nine exact effects). Original eight-effect duration ceiling retained. Global chrome pointer is covered by the illustrated full-screen game, so the test activates the real accessible mute button by Space and verifies mute state. This does not change layout. Additional final full suite and train/visitor/Pearl native qualification recorded separately before combined preview push.

Final native addendum: real Grand Final Express outbound departure effect played once while the existing ticket and both travel checkpoints passed; actual Aurora's legacy guidance displayed the unchanged non-modal caption and the exact voice, then stopped at departure. Nine new effects natively decoded. Actual centred Pearl Pitch scoring throw played the authored table score and returned to Just Games without creating Adventure save; the initial test fixture lacked a touch context, corrected to use the existing actual touch controls. All 1,431 local units, unchanged format/lint/typecheck/policies, strict startup budget/build/static and project-contract checks passed. Exact protected CI still required; no production release.
