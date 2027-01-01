---
id: SOUND-04
title: Character introduction voices
status: in_progress
autonomy: amber
depends_on: [SOUND-01]
parallel_safe: true
human_gate: Owner audition of voices and protected exact-head qualification before production.
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Exact registered speaker and text identity, optional local media, subtitle progression and cancellation, shared voice settings, three reachable quest introduction routes.
---

# SOUND-04 · Character introduction voices

Preserves the approved Pip cast and all existing dialogue, progression and save behaviour. Willow has three intro lines (first line shared with exact prepared text), Nova has three, Ripple has two. The binding requires the registered dialogue/node, exact speaker and exact text plus existing local catalogue ID/path; if a line is edited or missing, it remains text-only rather than playing stale audio. Pebble remains text-only: chosen public provider voice returned HTTP404; no alternate casting or repeated generation was attempted.

The game assets are locally served, original ElevenLabs text-to-speech of existing fictional game scripts with public default voice names Maisie (Willow), Jade (Nova) and the replacement stock Lily voice (Ripple); Willow and Pip retain their approved character timbres with a gentler pitch-preserving cadence, while Ripple is a new natural read with no post-production pitch/formant effect. Nova's approved audio is unchanged. No extra words, audio metadata, account data, credential or provider calls at runtime. These are technical measurements, not a claim of owner listening acceptance.

| File | Pitch | Tempo | Seconds | LUFS | dBTP | Bytes | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---|
| `nova-first-race-intro-1.mp3` | 1.12 | 1.13 | 4.571 | -20.1 | -3.3 | 55,214 | `e1f442387891075a597880027ab0e35e6a3be120f6720511d4073c8f3e585a40` |
| `nova-first-race-intro-2.mp3` | 1.12 | 1.13 | 7.941 | -20.0 | -2.2 | 95,652 | `65f04289f5e9942dac58507c0aca414789cb66bb75793aa385ed6016f36bbcf9` |
| `nova-first-race-intro-3.mp3` | 1.12 | 1.13 | 5.355 | -20.5 | -2.3 | 64,618 | `e5d749defe6b8604455ca9f265b6cb9e59127bfcea5bb8a216f8d0dee014f882` |
| `willow-moonflowers-intro-1.mp3` | 1.22 | 0.954 | 3.792 | -20.2 | -4.0 | 45,836 | `af77d885e669e6eb458a83a8742f9e27400ba9ca1727e5916e0a9ad70e63353f` |
| `willow-moonflowers-intro-2.mp3` | 1.22 | 0.954 | 4.080 | -19.9 | -2.5 | 49,292 | `ea7d8af07b4aae5ffe8a7e3341e7ed0913a3a61653c3df85a6072295d7783629` |
| `willow-moonflowers-intro-3.mp3` | 1.22 | 0.954 | 4.704 | -19.7 | -3.5 | 56,780 | `7edcbf3afc1de082e4489daf8deb752af57b4ca6dd0c3ea38caf5ca291ba4a3a` |
| `ripple-brook-song-intro-1.mp3` | 1.00 | 0.94 (provider) | 9.504 | -20.7 | -2.0 | 114,380 | `0067335072c987cf9ae3f46d243a1fe8044b195e59821214b445935803fff5aa` |
| `ripple-brook-song-intro-2.mp3` | 1.00 | 0.94 (provider) | 7.608 | -20.5 | -4.5 | 91,628 | `5cefd1eafa25238420d4e576af59fa572d7ad6a76b9347bef87c12354bc95fdf` |

Combined candidate qualification: 50 focused audio/binding unit tests, TypeScript, production build, architecture and static smoke passed. Real Chromium played and cancelled the approved Pip welcome and the complete Willow, Nova and Ripple introductions via their reachable NPC routes, with exact subtitle and one active clip at a time; Pebble was explicitly skipped for missing media. Total combined suite: seven passed, one intentionally skipped. Startup gzip 546.5/560 KiB, 112/112 JavaScript chunks, largest lazy 31.4/32 KiB. Owner audition remains open.

## Listening feedback revision (1 January 2027)

David found Pip and Willow a little too fast, approved Nova unchanged, and rejected Ripple's robotic read. The Pip B master (same voice, all original words) is lengthened with pitch-preserving tempo ratio 0.875: 4.937s → 5.616s, -19.7 LUFS, -1.8 dBTP, 67,724 bytes, SHA-256 `77b3767608d8ff3a5a95680324d53932549bff0692dc3023306186cc30e7c4da`. The three Willow masters retain their exact original cast/timbre, with pitch-preserving tempo ratio 0.90 rather than further pitch processing. Effective source tempo is approximately 0.954. Ripple's two exact existing subtitle lines were newly recorded with a different default voice, natural expressive provider settings (speed 0.94), then levelled and re-encoded without pitch/formant manipulation. The original voice path, dialogue identity, fallback and subtitle progression remain unchanged. Nova's three files are byte-identical. The new voices are preview-only pending listening acceptance; technical decode and peak measurements are not a substitute for that review.

Feedback revision verification: 34 focused voice/audio unit contracts and native Chromium Pip, Willow, Nova and Ripple tests passed after editing the recordings (four passed, Pebble explicitly skipped for absent optional media). All exact dialogue and cancellation assertions stayed intact. The voice-only production build/catalogue check and original performance gates passed (546.5/560 KiB startup, 112/112 chunks). Human listening remains pending for the revised masters.

## Quest follow-up pass (1 January 2027)

The owner asked to continue in the combined World/audio preview while he was away. The exact registered quest routes now use the same Willow, Nova and Ripple stock voices and accepted mastering direction for reminders, complete/return dialogue, and follow-ups. Nineteen unique recordings cover twenty additional exact bindings: nine Willow, six Nova and four Ripple clips. Willow's identical planting sentence in the already-prepared and return branches shares one recording; the two subtly different thank-you lines are not aliased. Nova has distinct first-place and ordinary-finish dialogue, neither changes race outcome or unlocks. The new recording scripts are frozen against exact dialogue/node/speaker/text and local catalogue identity. No runtime provider request. Pip's single accepted recording is preserved, and no replacement or new line is guessed because his pilot's selected stock identity was intentionally not persisted. Pebble remains text-only.

All 19 original scripts were generated successfully in one bounded existing-allowance job [53176839887](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53176839887), no retries or purchase; forecast 1,760 included characters and hard cost guard 3,900. Willow pitch/tempo 1.22/0.954, Nova 1.12/1.13 (same as approved), Ripple natural provider pace 0.94 without pitch shift. All clips were normalised and mastered mono 48 kHz 96 kbps; measured -20.4 to -21.3 LUFS and decoded true peaks at or below -2.69 dBTP, durations 2.736–7.272 seconds. Exact caption, asset identity and SHA-256/duration/mastering evidence are in [the quest voice manifest](SOUND-VOICE-QUEST-FOLLOWUP-ASSETS.json). Existing approved clips are unchanged. Native Chromium qualification passed eight reachable actual shared Talk routes (five new and the three unchanged introductions), with one intentional optional Pebble skip. Each route asserted exact captions and matching playback, prior voice cancellation and no residual audio after completion; Nova's two outcomes were seeded independently to exercise the real result conversation selector. Seven voice binding unit contracts, 107 verification policies, TypeScript/build, static smoke, catalogue and architecture checks passed. Unchanged performance budgets: 557.0/560 KiB initial gzip, 111/112 chunks, 31.7/32 KiB largest lazy and 485/520 KiB raw entry. Owner listening and protected exact combined CI remain separate gates; this is preview-only.

### Voice metadata and cancellation headroom

As the exact frozen script registry expands, registered conversations import it on demand. Captions and ordinary generic reactions never await a network round trip. A small line-scoped playback owner stops prior audio immediately and discards any late result after the next line, close or scene shutdown; a failed or unavailable local recording retains text and the existing reaction fallback. No voice text, source or audio identity changes in this refactor. The already startup-loaded generated audio catalogue is grouped with the existing core data chunk rather than creating a new common dependency chunk. This retains the strict 560 KiB initial/112-chunk limits (555.0 KiB initial, 112 chunks, 31.7 KiB largest lazy, 469.3 KiB raw entry); no performance threshold changed.

Native combined lazy-loading regression passed 10 routes (8 cast routes, Pip cancellation, and a cold intercepted metadata request where the user advances before it resolves; only the second Willow voice was created and Escape stopped it). One optional Pebble text-only skip. Four new token/late/fallback unit contracts supplement the exact binding suite.

## Picnic and Starwell candidate cast (1 January 2027)

Two previously unvoiced characters now have provisional original stock-voice recordings using licensed Infinity choices listed in the [official ElevenLabs voice migration mapping](https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-are-default-voices). Marigold is intended to be cheerful and theatrical (Elowen, natural pace 0.94 with modest pitch 1.08, no tempo acceleration); Lumi is intended to be gentle and quietly curious (Eddie, provider pace 0.92 and unshifted). These are new audition candidates, not owner-approved replacements. All 14 exact registered line/prompt scripts (10 Marigold, 4 Lumi) were generated in one bounded included-allowance run [53181784480](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53181784480), forecast 1,582 characters, cap 3,600; no repeat or purchase. Choice prompts are spoken, and the three Picnic theme responses are distinct exact bindings without changing choice effects. Starwell lines use the existing registered discovery quest path. Every master was decoded, mono 48 kHz 96 kbps, measured -20.32 to -21.87 LUFS, true peak at or below -2.52 dBTP, 1.968–10.560 seconds. See [exact script and audio manifest](SOUND-VOICE-PICNIC-STARWELL-ASSETS.json). Existing approved music, voices and effects remain byte-identical; no runtime API calls. Local route qualification and the owner's aesthetic review are separate.

The five actual native paths passed in 2.8 minutes: Marigold waiting for Cake, separately selected Sunshine, Moonflower and Rainbow choices with exact spoken prompts and distinct responses, and Lumi's revealed Starwell introduction. Exact caption, prior-clip cancellation and final silence assertions passed. Thirteen focused unit contracts include all exact new bindings, all Marigold choice branches and Lumi intro/follow-up, plus cold-loading/cancellation behavior. The actual combined 97-asset build passes unchanged performance limits: 555.2/560 KiB initial, 112/112 chunks, 31.7/32 KiB largest lazy, raw entry469.3/520. Native follow-up variants are exact binding-qualified rather than claimed fully played.
