---
id: SOUND-01
title: Audio playback foundation and controlled pilot
status: in_progress
autonomy: amber
mini_game_platform_impact: none
test_impact_stage: provisional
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
