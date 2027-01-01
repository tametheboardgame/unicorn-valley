---
id: SOUND-02
title: World ambience and spatial emitter coverage
status: in_progress
autonomy: amber
depends_on: [SOUND-01]
parallel_safe: true
human_gate: Consolidated owner preview acceptance and protected exact-head qualification before production.
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Shared layered ambience, local catalogue gating, canonical world spatial falloff, interior variants, native WebAudio resource lifecycle, existing Glade stream, music and save isolation.
---

# SOUND-02 · World ambience

Engineering based on the owner-approved SOUND-01 candidate. The existing spatial Glade stream retains its approved bank falloff, volume priority and native PCM loop; no original soundtrack assets or scene art are replaced. Bindings support optional assets until a genuine local MP3 is ready and appears in the generated catalogue; the seven approved-for-generation originals in this batch are now catalogued for the next preview. Missing beds are silent, not downloaded at player time; no placeholder audio files or synthetic repeating ambience tones.

## Authored scene plan

| Original asset path (all now catalogued) | Scene owner and behaviour |
|---|---|
| `/audio/ambience/glade/stream.mp3` (existing) | Moonflower Glade/Patch; approved spatial horizontal bank falloff |
| `/audio/ambience/world/meadow.mp3` | Quiet constant bird/breeze bed in Glade/Patch, Rainbow Meadow, Windmill Lookout; very low base in Sunbeam |
| `/audio/ambience/world/hearth.mp3` | Cottage Interior's canonical fireplace; quiet constant only in the `bakery` variant of shared VillageInteriorScene |
| `/audio/ambience/world/fountain.mp3` | Sunbeam Village, distance to canonical layout fountain collision rectangle and camera visibility |
| `/audio/ambience/world/cascade.mp3` | Crystal Brook; distance to the canonical watercourse segment bounds and upstream cascade, not a giant rectangular source |
| `/audio/ambience/world/cavern.mp3` | Quiet constant Crystal Grotto cave atmosphere, not Crystalarium's tuned activity audio |
| `/audio/ambience/world/woodland.mp3` | Quiet constant Whispering Woods, Firefly Grove, Woods Cup entry |
| `/audio/ambience/world/surf.mp3` | Starlight Beach shoreline/pier spatial distance; quiet constant Coral beachcombing only |

Title, arcade, races, library, boutique, other houses, Crystalarium and Hollow Tree Nook intentionally have no new ambient beds. Source geometry comes from the existing canonical world map modules or the stable `village-interior-id` scene data. No WP08 graphics edits. No invented interior fire source position.

## Runtime and acceptance contracts

- The central bindings resolve only catalogued local MP3s, with up to two unique active beds. Combined relative gain never exceeds the old ambience mix ceiling; first-layer priority means the approved Glade stream keeps exactly its previous gain curve. Meadow ambience fills the available headroom nearby and remains gentle away from the stream.
- Constant beds start at their configured level; spatial sources default to zero until the player and camera are known. Sample at 10Hz and smooth each native node using WebAudio gain automation. At the far side/off-camera, water is very quiet or stops audibly without needing a new decode.
- Native decoded loops retain a quarter-second equal-power PCM overlap. One shared cache de-duplicates concurrent decodes and retains at most four settled clips. Removed paths disconnect before new ones start. Stop all on global mute, ambience off/zero, scene departure or hidden tab; no late decode may create a stale source. Resume and same-scene interior variants re-bind without affecting music selection.
- Unit contracts exercise geometry and viewport attenuation, catalogue/variant isolation, shared cache, two-loop limit, stale/missing source and native seam behaviour. Native browser contracts cover previous stream near/far/cottage exit and new route: Glade near/far, mute/unmute, Sunbeam fountain, bakery hearth, library isolation, local asset request integrity. Actual listening on Eleanor's tablet remains the human review gate.
- Audio assets must be genuine original provider output, staged separately with duration/encoding/hash/rights and included usage verification. Do not imply that planned files were generated or that a no-asset unit test qualifies their sound. Full original asset playback, route checks, production build and protected CI remain required for the expanded preview/release.

### Independent engineering qualification (1 January)

Exact base `40580363af78839f8464b2c11742fab652e69b21`. Typecheck, 41 focused unit contracts, architecture boundary tests, build, strict JS budgets, local catalogue and static smoke passed. The pre-existing native spatial Glade regression and the new route ran in real Chromium with the original catalogue: both passed (20.1s, 24.2s). This confirms the approved loop remains intact and missing optional assets cause no erroneous network requests or ambient leakage. It does **not** claim the seven new clips are present or audible; repeat the native route against the expanded authored catalogue before calling this pass preview-qualified.

Canonical CrystalBrookMap is now shared by the startup audio sampler and the existing region; co-locating it in the existing core-map chunk keeps the unchanged 112-chunk budget. There are no scene-art or gameplay changes.


### Authentic asset intake (1 January 2027)

Exactly the seven original ambience clips from the owner-authorised bounded ElevenLabs batch were normalised, decoded and qualified in a separate local intake. Their exact byte count and SHA-256 were independently rechecked during integration. No other provider, generated placeholder, replacement of the accepted stream, purchase, top-up or overage was used. Provider account/transport data is not part of the game assets. Each clip is a ten-second bed; the runtime PCM overlap removes its decoder restart.

| File | Duration (s) | Integrated LUFS¹ | True peak dBTP | Bytes | SHA-256 |
|---|---:|---:|---:|---:|---|
| `cascade.mp3` | 10.031 | -22.3 | -12.4 | 120,729 | `e5f1de9fc2461e87261e7be8c5ba6229333311c3272f1e03b198df8329fcd2a5` |
| `cavern.mp3` | 10.031 | -26.3 | -14.3 | 120,729 | `007ccc5619069911df23ce4516d9fefcd793d6cf8ea0c5272334c288f6c3c145` |
| `fountain.mp3` | 10.031 | -22.3 | -6.6 | 120,729 | `35bf6da308d86160ada0385941b345e1ff141636c2267b13623d45770e3bd787` |
| `hearth.mp3` | 10.031 | -26.1 | -1.0 | 120,729 | `2feaffd58167ab107e33b1b5a19a1691c3d45193e61d99862c64ae01bd5ad02b` |
| `meadow.mp3` | 10.031 | -24.1 | -11.7 | 120,729 | `008dfe926960d8e90439d5c1d2d2c1465be4e4aa0d2f706aaaf2c4f5c3023a9c` |
| `surf.mp3` | 10.031 | -24.9 | -10.2 | 120,729 | `0bdf892f478e1323fc49c5e5aa3d858713b6882dff3cd47ea5c16a431016a53e` |
| `woodland.mp3` | 10.031 | -25.0 | -10.4 | 120,729 | `01b63567ed72c44d76eda4da94a429019e195c51d2738d1051c8616f9a272d92` |

¹ Offline integrated reading of the original normalised game clip; it is not the delivered scene mix. The runtime keeps the unchanged master/ambience settings and independently spatialises/mixes the sources. Human listening/ear acceptance is still required.


### Integrated actual-media qualification

Combined with SOUND-03, the native Chromium initial catalogue route now passes **with** the seven new original beds (not just planned paths): two simultaneous decoded Glade layers, near/far stream gain unchanged, global mute/unmute, fountain distance, the shared meadow cache requests each clip once, bakery hearth audible and library silent. The separate native region route also passed Cottage fireplace near/far, Crystal Brook cascade near/far, Crystal Grotto cavern and woodland constant beds, Beach surf near/far and no bleed into the arcade. All seven new ambience clips were actually requested and looped natively across the two routes. Existing Glade and Pip voice cancellation regressions also passed with the expanded catalogue. Five native Chromium regressions passed in total (1.9 minutes), including SOUND-03's native SFX decode and race event check. Strict combined production performance: 545.3/560 KiB startup gzip, 112/112 chunks, largest lazy 31.4/32 KiB.

This verifies playback, gain and resource lifecycle; it is not a subjective listening judgement or an owner-approved production release. Review the route on headphones/desktop and the actual tablet in the consolidated preview.

## Combined preview checkpoint

With eight new voice clips and all eleven SFX present, both ambient route regressions passed natively in the same candidate, with actual decoded beds, two-layer bounds, clean transitions, source attenuation and mute. Start-up stays within 546.5/560 KiB gzip, 112/112 chunks. Owner listening and native device replay remain required separately.
