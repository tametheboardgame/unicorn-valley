---
id: SOUND-PLAYTHROUGH-20270102
title: Playthrough audio corrections
status: in_progress
autonomy: amber
depends_on: [SOUND-WORLD-COMBINED-PREVIEW]
parallel_safe: true
human_gate: Owner listening approval and combined protected exact-head qualification before production.
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Existing NPC voice replacements, dedicated interaction sounds, world movement surfaces and repaired fountain sound state.
---

# Everhorn playthrough audio corrections — review candidate

**Baseline:** combined preview `64c2b473b9f03887536124dde6e7325a177054fa`. Isolated audio candidate, no graphics sync or production changes. Feedback IDs refer to the 2 January playthrough log.

## Changes

- PT-02, PT-04, PT-05, PT-30, PT-37: replace all 33 existing exact recordings for Tansy (10), Milo (4), Quill (6), Luma (1), Sandy (4), Splash (6), and Sundae (2). Tansy is female, Quill an older male profile, Luma a bright youthful female profile, Milo and the beach children more youthful distinct performances. Text, exact binding paths, other voices and their scripts unchanged. Strictly gender-labelled stock voices selected, young/elder categories preferred, then local bounded pitch shaping without changing post-processing tempo. This is a recast candidate: perceived age/timbre still requires owner listening approval rather than claiming a measured pitch proves an age. Asset manifests retain content SHA-256, duration, loudness, peak and pitch/tempo metadata.
- PT-07, PT-17, PT-23: actual exterior bell and bridge singing-crystal interaction IDs mapped to dedicated authored effects; the bell's reward sounds no longer overlap its own ring, without suppressing quest or save events. The initial Windmill indoor chimes used three distinct authored cues in a repeating series, including third tap; owner listening feedback prompted the ten-tone replacement below.
- PT-21: wet footsteps in Meadow basin/outflow and Brook river/feeder, against canonical geometry. Bridges and stepping stones remain dry, including Glade's dry bridge. No overlapping/queued steps or changes to race sound or player motion.
- PT-15 (audio only): repaired fountain uses full existing spatial fountain gain; unrepaired state uses a quieter trickle. Refresh actual saved flag on village entry and update on the flag event, not per-frame persistence reads. Fountain visual animation belongs to the graphics/general integration work.

All six new non-musical effects and 33 exact voice recordings came from the existing scoped ElevenLabs workflow [run 53288573266](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53288573266) (39/39 generated, no new full music). The candidate contains no generation workflow, credential, private-stock identifiers or raw artifact. Corrected local mastering ensured all 33 clips have bounded loudness and true peak; all new SFX peak 0.303–0.611 and 0.021–0.093 RMS. Original processed clip locations are maintained.

## Verification and remaining review

- Audio catalogue generated and exact check passed; source typecheck passed. 84 targeted audio/voice unit tests in nine files passed.
- The initial candidate passed all seven actual interaction/movement/ambience browser tests in hosted [run 53292691626](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53292691626), including repaired fountain, bridge crystal, bell, three chimes and wading. Local Chromium was unavailable under the host sandbox.
- The owner approved the initial preview except for the exterior bell, indoor chime timbres and Sandy voice. See targeted follow-up below. Re-run current graphics integration because geometry can change.
- PT-45: podium announcer deferred until coherent ceremony path/Grand Final redesign. PT-11/18/25/53 and new character dialogue depend on gameplay/story rewrites and must be voiced only after the final texts stabilize. No approved Pip or Nova audio altered. No new soundtrack; music decisions remain reserved for joint review.


## Owner listening follow-up — 2 January

- Replaced only the rejected audio: one stationary deep bronze tower bell, ten distinct single-strike wind-chime tones, and Sandy’s four exact lines. No approved voices, sound effects, or music changed. All fifteen original clips generated once using the existing scoped ElevenLabs provider in [run 53293955209](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53293955209). No full music generation or soundtrack changes.
- The exterior bell is now an 8.5-second bronze strike; the generated recording was slowed by sample-rate conversion to bring its strong ringing partials much lower and leave a natural decay. The ten 4.6-second chimes retain their separately generated single strikes with gentle high-end control and a quiet diffuse reverberant tail. The random pool uses equal probability among the ten except the immediately previous tone; all ten are reachable, and a new strike replaces rather than layers the previous Lookout ring. No generic fallback beep is used for these authored sounds.
- Sandy is recast using a different, young-labelled male stock performance at natural speed; no artificial pitch, formant or time shaping. Only level normalization and MP3 encoding are applied. Splash, Sundae, Pip and all other approved audio remain byte-identical, verified by comparison to the previous candidate (384 unchanged files; 15 changed/new).
- All fifteen replacements passed decoding, peak/range and duration checks. The four Sandy lines retain their caption, original recording duration and exact binding path. Audibility and objective spectra were checked; the final artistic character and timbre remain subject to owner listening, not a claim that pitch measurements prove voice age.
- Ten-tone reachability and no immediate repeat are tested deterministically; exclusive playback is unit-tested. Real in-world activation tests check the actual chime prompt on twelve presses without assuming a fixed random sequence. Review-only exact-head hosted browser qualification remains the release gate.
