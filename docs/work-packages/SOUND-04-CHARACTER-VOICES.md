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

Preserves approved Pip recording and all existing dialogue, progression and save behaviour. Willow has three intro lines (first line shared with exact prepared text), Nova has three, Ripple has two. The binding requires the registered dialogue/node, exact speaker and exact text plus existing local catalogue ID/path; if a line is edited or missing, it remains text-only rather than playing stale audio. Pebble remains text-only: chosen public provider voice returned HTTP404; no alternate casting or repeated generation was attempted.

The game assets are locally served, original ElevenLabs text-to-speech of existing fictional game scripts with public default voice names Maisie (Willow), Jade (Nova) and Talia (Ripple); pitch/formant and tempo processing gives characters distinct playful registers. No extra words, audio metadata, account data, credential or provider calls at runtime. These are technical measurements, not a claim of owner listening acceptance.

| File | Pitch | Tempo | Seconds | LUFS | dBTP | Bytes | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---|
| `nova-first-race-intro-1.mp3` | 1.12 | 1.13 | 4.571 | -20.1 | -3.3 | 55,214 | `e1f442387891075a597880027ab0e35e6a3be120f6720511d4073c8f3e585a40` |
| `nova-first-race-intro-2.mp3` | 1.12 | 1.13 | 7.941 | -20.0 | -2.2 | 95,652 | `65f04289f5e9942dac58507c0aca414789cb66bb75793aa385ed6016f36bbcf9` |
| `nova-first-race-intro-3.mp3` | 1.12 | 1.13 | 5.355 | -20.5 | -2.3 | 64,618 | `e5d749defe6b8604455ca9f265b6cb9e59127bfcea5bb8a216f8d0dee014f882` |
| `willow-moonflowers-intro-1.mp3` | 1.22 | 1.06 | 3.422 | -19.7 | -3.4 | 41,422 | `f2e6e4cfe79788cd6cb99c79651f3fed03f7fa0dc68897b3b7848c69a02685e2` |
| `willow-moonflowers-intro-2.mp3` | 1.22 | 1.06 | 3.683 | -19.6 | -2.1 | 44,556 | `fdb0da45ec2ac1f2146e715acf11740118aea4b46e51cc07a5f571f1812d58f4` |
| `willow-moonflowers-intro-3.mp3` | 1.22 | 1.06 | 4.258 | -19.6 | -3.1 | 51,453 | `1f65caa9904899616e1ef0db9d4825fab5fc642cc7bdba44cf40f0c572a84460` |
| `ripple-brook-song-intro-1.mp3` | 1.15 | 1.02 | 7.602 | -19.9 | -2.3 | 91,577 | `32a4712580f4ebf4369e252fc8a4b47dd377382c79a70afe71e8afeadb96ed04` |
| `ripple-brook-song-intro-2.mp3` | 1.15 | 1.02 | 6.818 | -20.4 | -2.4 | 82,173 | `1af90da6185e07d6632b93eff0ff53fb959c7782fcada5a637ebc43e645267fa` |

Combined candidate qualification: 50 focused audio/binding unit tests, TypeScript, production build, architecture and static smoke passed. Real Chromium played and cancelled the approved Pip welcome and all three complete Willow, Nova and Ripple introductions via their reachable NPC routes, with exact subtitle and one active clip at a time; Pebble was explicitly skipped for missing media. Total combined suite: seven passed, one intentionally skipped. Startup gzip 546.5/560 KiB, 112/112 JavaScript chunks, largest lazy 31.4/32 KiB. Owner audition remains open.
