---
id: SOUND-PROGRAMME
title: Everhorn sound production programme
status: in_progress
autonomy: amber
depends_on: [SOUND-00]
parallel_safe: true
human_gate: Foundation approved 1 January; exact-head protected CI before release; consolidated preview acceptance for subsequent audio expansion.
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Programme sequencing and release gates for world ambience, shared cues, dialogue, music, and final audio acceptance.
---
# SOUND — Everhorn audio production programme

Status: SOUND-00 complete; SOUND-01 foundation and pilot accepted by David on 1 January 2027 at 13:05 GMT, subject to final qualification before release. The owner approved the revised order below and autonomous work on subsequent passes bundled into a preview with a route-by-route checklist. Keep this independent of World graphics and Story House. Preserve the accepted soundtrack, cast and saves; no purchases, top-ups or overage. Only the accepted foundation is authorised for production; later expansions need a reviewed preview.

## Goal

An expressive, coherent soundscape: original region and activity music, environmental ambience, feedback sounds and optional character dialogue voice acting. Use Suno only for original music and ElevenLabs for speech, ambience, sound effects and short cues where authorised, using existing account allowances only under an agreed usage ceiling. Never use a protected melody, hook, recording or imitation of a real individual's voice without rights/consent. Use original fictional character voice designs or suitably licensed voices. Check generation and download/publication rights for each asset; the public repository and eventual distribution require appropriate rights.

## Work packages

1. **SOUND-00 — Inventory and audio direction.** Audit actual music/SFX files, assignments, procedural fallbacks, every dialogue source and stable line identity; reconcile against [the existing upload guide](../AUDIO-UPLOAD-GUIDE.md). See [the baseline inventory](SOUND-INVENTORY.md) and [static voice candidate list](SOUND-VOICE-INVENTORY.json). Runtime dialogue variants remain a named reconciliation task; distinguish candidate inventory from a render manifest. Mark retain, improve, missing, and deferred with an owner. Establish region palettes, instruments, tonal motifs, voice characteristics and mix reference clips. Preserve existing accepted tracks where suitable.
2. **SOUND-01 — Foundation and controlled pilot.** Complete the safe asset pipeline and playback foundation: playlists and scene context continuity, independent voice/ambience/SFX controls, exact dialogue binding and cancellation, original Boardwalk Dash and approved Pip B, spatial gapless Glade stream, responsive music picker. Record asset identity, source/rights, duration, hash, encoding and stable binding. Preserve historical pilot checkpoints in [SOUND-01](SOUND-01-AUDIO-FOUNDATION.md). Qualify and release exact approved changes.
3. **SOUND-02 — World ambience.** Distinctive but restrained ambience for world areas and interiors: birds, wind, waves, streams, cave air, hearths and shops. Prefer a quiet base layer and position-dependent emitters only where the scene geometry supports it; reuse canonical anchors or stable world coordinates, not WP08 art assets. Keep loops gapless, fade with distance and camera visibility, stop on exit, mute and hide, avoid multiple stale layers. Verify transitions and headphone/tablet balance.
4. **SOUND-03 — Event sound effects.** Audit world, menus, interaction, collecting, doors, hoofsteps, magic, crystal resonance, rewards, racing and arcade feedback. Replace weaker generic cues using stable semantic event IDs rather than individual game rewrites. Preserve effective authored effects, credible action feedback, spatial treatment where useful, non-intrusive concurrency and mute behaviour.
5. **SOUND-04 — Character voices.** Build a consistent cast bible for Pip, Echo, Fern, Maple, Coral, Quill and recurring fictional speakers. Pin the verified source for approved Pip before further lines; do not silently recast. Prioritise the core quest and tutorials then residents. Captions verbatim and exact stable line/speaker binding; dynamic names retain text-only fallback; no player-time provider calls. Keep independent voice settings, cancellation, ducking and optional playback. No Story House narration in this programme.
6. **SOUND-05 — Targeted original music.** Audit existing theme coverage and variety first; keep accepted tracks and Boardwalk. Prioritise actual gaps in interiors, regions and activities rather than replacing music for its own sake. Suno exclusively for new original music; audition before a separately confirmed limited download, document distribution rights, encode web-ready and preserve scene/Chosen-track behaviour.
7. **SOUND-06 — Full sound polish and consolidated review.** Balance levels, transitions and loops across the game, test on desktop, portrait/tablet, muted/hidden/unlock, repeated enters/exits, save isolation and performance, and provide one immutable preview with a detailed route-by-route user checklist. Continue fixes autonomously; subsequent production requires owner acceptance and protected CI.

### Batch discipline

For each authorised batch forecast the existing allowance, use the official provider only, enforce the scoped credential cap and fail closed before any overage. Stage offline, cache by text/prompt/source identity, no automatic repeat charges or downloads, record duration, SHA-256, model/identity where appropriately storable and rights. Listen, trim, normalise, validate decoded playback and loop seams; preserve rejected takes privately and publish only selected, rights-cleared game assets. No keys, provider account information or private transport links in public assets or logs. Keep original programme numbering cross-reference: old SOUND-02 pilot is now part of SOUND-01; old SOUND-03 music and ambience split to SOUND-02/05; old SOUND-04 effects → SOUND-03; old SOUND-05 voices → SOUND-04; old SOUND-06/07 batch and final acceptance → SOUND-06.

## First combined expansion candidate

SOUND-02, SOUND-03 and SOUND-04 are implemented as a single reviewable preview, independent of World graphics and Story House. Seven authored ambience beds join the approved stream, eleven event clips cover general and race feedback, and eight exact introductions give Willow, Nova and Ripple optional voices. Pebble remains text-only after a provider availability error. See [world ambience](SOUND-02-WORLD-AMBIENCE.md), [semantic effects](SOUND-03-SEMANTIC-SFX.md) and [character voices](SOUND-04-CHARACTER-VOICES.md) for asset identity and tests. SOUND-05's original Arcade auditions are generated but not downloaded; retain existing soundtrack until the required download-credit confirmation. No new consumption or automatic retries before review. SOUND-06's owner listening pass and remaining surface, interaction, and cast gaps remain open.

## Operating rules

Use existing [audio foundation and guide](../AUDIO-UPLOAD-GUIDE.md), existing scene/cue contracts and established content-addressed asset staging. Coordinate changes to shared audio, dialogue and World files with their owners, not concurrent overlapping changes. The foundation cast choice and production release are approved subject to qualification; new cast and sonic changes go through the subsequent consolidated preview. Provider usage must be confirmed, allowed and capped before generation; production release of the expansion remains separately authorised. No credentials, private staging URLs or private account details in repository.

### Owner listening feedback revision — 1 January 2027

The owner approved Nova's voice, the beach sound and other tested details, while requesting a gentler speech pace for Pip and Willow, a natural replacement Ripple cast, more audible hearth/woodland/cavern ambience against music, clear countdown beeps and first-place-only celebratory finish feedback, and distinct musical pitches for the three Grotto crystal notes. These are targeted changes in the combined preview, not a new gameplay or music programme. Preserve Nova, beach and Glade masters/bindings and the underlying quest/race progression. All revisions still require local/browser qualification and owner listening review before expansion production release.

### Preview follow-up: actual first-time Adventure paths

The second listening pass found Nova's first run still used legacy action sounds and active Grotto notes overlapped normal discovery reward audio. SOUND-03 now explicitly qualifies that tutorial race and the active Echo quest rather than assuming a generic race or inactive note demonstration proves them. The Everhorn Pages project is the canonical public and preview hostname. The legacy Unicorn Valley Pages project is still intentionally playable for save recovery under EH1B; it should not be the primary URL for new preview handoffs.

### Third listening follow-up: singing crystal resonance

The Grotto notes now sustain and decay for over five seconds, with layered slow-beating harmonics instead of a short pluck. The actual Grotto quest route, cue identity, note/reward isolation and existing race feedback remain the qualification target; the preview must be listened to before production release.

### Overnight 1 January continuation

David explicitly approved completing the remaining character voices and sound effects autonomously, while reserving selection of all further full soundtracks for a joint review tomorrow. Keep the combined graphics/audio draft separate from production and the active graphics and Story House branches. SOUND-04 and SOUND-08 now cover 279 new speech recordings and ten new effects overnight. The 386-file local catalogue contains 321 unique voice assets covering 44 named characters, 44 effects, eight ambient loops and the thirteen existing music tracks. Every existing local voice asset has a frozen actual binding; no runtime provider request or new full song was introduced.

Tomorrow's music review priorities: distinct identity for interiors (Bakery, Twinkle & Thread, homes, library and workshop where appropriate), cup hub and clubhouse music, championship village/train and the Grand Final's gallop, surf and kart identity. Decide together which existing themes to keep or assign, where looping/crossfade is appropriate, and what genuinely new original full tracks need to be generated. Do not generate or download tracks automatically before that review.
