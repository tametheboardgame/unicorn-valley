---
id: SOUND-01
title: Audio playback foundation and controlled pilot
status: in_progress
autonomy: amber
depends_on: [SOUND-00]
parallel_safe: true
human_gate: Pilot voice and music choice; exact-head verification and user approval before production.
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Shared contextual music, dialogue playback, independent ambience and effects, World, racing and arcade scene entry, sound settings, native media lifecycle, save isolation and performance.
---

# SOUND-01 · Contextual playback foundation

David authorised starting SOUND after the 1 January inventory. Preserve the existing authored tracks and game saves; no production deployment. This package is independent of the World art preview and Story House batches.

## First checkpoint

- Scene music now rotates the full central playlist on native ended events; a single-track context and Chosen Track mode loop as before. Shared-context entries resume the active track, including a secondary track. Mute, hidden-tab resume, stale events and crossfade guards are covered by focused unit tests. No timed synthetic playback in the game.
- Give Grotto/Crystalarium their own context using existing Echoes of the Crystal Cave as the theme; explicit Arcade and Championship contexts reuse suitable already-authored music pending new approved assets. Arcade and Championship scenes enter their actual keys rather than impersonating Crystal Brook. Other mapped activity families use existing music; rhythm timing and Grand Final's existing manual race controls unchanged.
- Beach still uses its procedural fallback until an approved original theme is qualified. No authored assets in this checkpoint.
- Local focused audio and settings unit tests: 26 passed before final browser additions. Typecheck, audio catalogue, production build, architecture and performance budgets passed (539.8 KiB gzip startup of 560; 112/112 chunks, largest lazy chunk 31.4/32 KiB), static smoke checked 13 assets. New native browser test exercises playback, seeks to the end and checks the shared-context secondary track. Run it and CI before claiming preview qualification.

## Next

Add separate voice channel/toggle/volume, stable dialogue identity and per-line local asset binding, cancellation on advance/exit/global mute, optional ducking. Keep caption-based game progression independent. Add authored ambience layer/cues only where verified; keep original procedural fallback. Pilot uses existing Glade music and a small set of fictional Pip voices and effects. Starlight Beach music auditions are generated separately, only the selected track may be downloaded; rights and credit limits must be verified and no additional spend or provider credentials exposed. Preview and cast/sonic acceptance required before further production.

## Voice playback checkpoint

Voice settings are backward-compatible with existing saves/settings. Captions remain authoritative. Static bindings require exact dialogue, node, speaker and line text; missing or changed lines retain existing reactions. Local voice clips are demand-loaded, cancelled on dialogue advance/hide, mute or hidden tab, and music ducks while speech is active. Sound settings include an independent Voice toggle and volume. No voice clips have been added yet. Focused tests: 36 passed; TypeScript passed. The first playlist browser regression passed (native media end and shared-context scene handoff). Qualify the integrated voice pilot with real assets before production.


## Bounded pilot asset and ambience checkpoint

- ElevenLabs pilot used one guarded, single-attempt generation workflow, with included paid allowance verified before each request. Five original clips decoded: two Pip voice auditions (6.64 and 7.60 seconds), appearance effect (1.52s), collect (1.04s), looping Glade stream (5.04s). The voice audition files are held separately until a cast choice; no private provider or account data is included in repository assets.
- Authored ambience now follows its own scene binding rather than a music context; looping stream stops when entering the cottage, changes with Ambience volume and mute, pauses when the page is hidden, and remains quiet if the authored file fails to decode. The SFX uses existing collect semantics, and Pip's appearance effect is tied to the actual arrival (not resumed dialogue).
- Game assets have provider metadata removed, stream level lifted by 6 dB with decoded headroom, and the generated catalogue checks both new ambience and effects. No production release. Beach's revised original surf-pop auditions are available for selection without yet consuming a download.
- Separate voice-control native browser regression passed; the aggregate settings/browser test was split after its earlier 75-second timeout on a busy runner, without removing assertions or enlarging the timeout. Native playlist regression had passed before authored ambience; rerun after integration.


## Pip art direction follow-up

The actual arrival puff is a sound effect, not a word spoken by Pip: the welcome subtitle now starts “Oh! Hello!” while the separate arrival cue remains. Owner rejected narrator-like takes and prefers a lively, playful, high-pitched fictional character. Three edited no-additional-credit auditions remove the initial spoken word and use distinct pitch/tempo/formant shifts; the owner selected sprite B at 12:06 GMT and the accepted welcome line is staged. Preserve the selected voice processing parameters for future lines: use the same default source voice choice (the A selection from the guarded ElevenLabs pilot), pitch ratio 1.38, tempo 1.20, shifted formants, crisp transients, 2 dB gain, limiter at 0.9; trim only unintended words or leading silence, not actual dialogue. Before further synthesis, verify the underlying factory voice matches the accepted audio; never silently recast. Reverb is situational, not baked into outdoor speech. Owner asked for faster, more energetic original surf-pop; the prior Surf B download selection is superseded. No download used yet.

The approved first voice binding passed 41 focused unit checks, typechecking, and a real Chromium regression verifying that the exact voice clip plays on the Pip welcome and cancels when the player advances. Catalogue contains the corresponding local audio asset. No additional voice generation.


## Starlight Beach theme accepted

Owner chose Boardwalk A on 1 January 2027 at 12:16 GMT, after iterating towards energetic original retro surf-pop (approximately 160 BPM). One included Suno Pro download used; the other five audition tracks were not downloaded. [Suno's paid-plan rights guidance](https://help.suno.com/en/articles/9601665) explicitly permits use in video games. This is a new original generated instrumental, not a reproduction of any reference song. Playback asset: 139.87 seconds, stereo 48 kHz, 128 kbps MP3, cover/metadata removed; source measured -14.8 LUFS, -3.7 dB true peak. No other music replaced. Starlight Beach, its Cup entrance and beachcombing use the same music context. Arcade and actual race music are unchanged. Exact asset SHA-256: `7589f3f43d0f20a0b976e8bdeb38ea24cb2b504687c252b2ca1a9e53a675557c`.

Native browser beach playback and track continuity into the Beach Cup entry passed; all 41 focused unit tests and TypeScript passed.


## Stream immersion follow-up (owner preview feedback, 1 January 12:33 GMT)

Pip B voice approved in the actual preview; keep the cast locked. The previous five-second HTML media loop had an audible gap and a fixed level throughout the Glade. It now decodes the existing ElevenLabs sound once to Web Audio PCM, overlaps the last/first quarter second with an equal-power crossfade and loops the resulting native audio buffer without an MP3 decoder restart. No new generation or download. A generation guard prevents a late decode leaking into another scene; mute, hidden visibility and leaving the scene stop the bed, which is cached for re-entry.

The Glade stream is a spatial source defined by the existing stream rectangle (1290–1510 world units). Distance to the closest bank and the current camera view determine audibility, sampled at no more than 10 Hz with smoothly automated gain. A close bank/bridge is clearly audible, the far side of the Glade is nearly silent, and off-screen water fades to zero. The scene music and Pip voice mix are independent, and indoors remains silent. Unit tests check monotonic falloff, symmetry, narrow view and PCM seam; a real Chromium test checks active native loop, volume near/far, returning near, global mute/unmute and stop on cottage entry.

Local follow-up qualification: 45 focused unit tests, TypeScript, build, architecture, catalogue and project contract passed; performance startup 541.6/560 KiB gzip, 112/112 chunks. Native Chromium continuity and spatial loop regression both passed, including near/far/return, global mute and unmute and cottage exit.

## Music settings polish (owner stream approval, 1 January 12:48 GMT)

The owner approved the revised stream in the actual preview. The remaining request was panel spacing, particularly the chosen-track picker covering its caption, and catalogue track order. The Music tab now has dedicated taller track and volume rows, with shared logical placement that accounts for minimum native control size; the focus outline stays away from the caption at both regular and compact desktop sizes. Portrait touch settings use more generous spacing and a high-contrast native selector. Numbered soundtrack entries are generated in numerical filename order; asset IDs, scene context playlists, saved explicit selection and other audio are unchanged. The first track is the default for an unset manual choice.

Local evidence: 46 focused audio/dialogue unit tests plus two shared layout geometry tests passed, typecheck, build, catalogue/project and architecture checks green, startup budget 541.8/560 KiB gzip and 112/112 chunks. Actual Chromium ordered-picker caption/focus clearance passed at 1280×720 and 800×450; portrait native 800×1280 selection/order passed. No new generation, downloads or changes to approved sound assets. Preview acceptance and full protected release qualification remain separate.

## Owner acceptance and release qualification (1 January 2027, 13:05 GMT)

David approved the exact preview of the polished Music panel (01–13 in catalogue order, spacious labels/selector/volume), in addition to the Boardwalk theme, Pip B welcome and distance-based gapless stream. The actual deployed Music settings were checked in a cloud Chromium session; selecting Boardwalk Dash and returning to Scene music both worked. David then explicitly authorised finishing the foundation release after code/documentation review and proceeding autonomously with the next audio passes for a consolidated preview. This is acceptance of the foundation, not approval to publish unseen later batches. Final merge requires protected CI on the exact reviewed candidate and verification of both production hosts; release completion is recorded only after the deployment checks pass.

## Protected CI follow-up (1 January 2027, 13:46 GMT)

Protected Chromium shard 5 exposed two specific settings regressions: the no-scroll test expected two old Sound rows instead of the four accepted master/voice rows; a legacy unscaled 10px CSS translation moved the native picker into its caption at compact viewport size. Removed only the obsolete translation; retained the accepted logical placement, all controls and numeric order. The no-scroll test now expects all four rows and consolidates redundant diagnostic lookups with real mouse navigation and every prior row/bounds/Done/no-scroll and keyboard assertion intact, without changing the 45-second timeout. Independent focused replay passed the desktop 1280×720 and 800×450 Music picker (24.8s), portrait 800×1280 touch picker (18.3s) and full no-scroll settings contract (37.5s); 36 focused audio/layout units, typecheck/build, format/lint, unchanged performance budget 541.8/560 KiB and 112/112 chunks passed. Require a new exact protected CI run before merge; no asset changes.
