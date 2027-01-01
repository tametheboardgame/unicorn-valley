---
id: SOUND-06-WORLD-MOVEMENT-ENVIRONMENT
title: World movement and environmental sound
status: in_progress
autonomy: amber
depends_on: [SOUND-03]
parallel_safe: true
human_gate: Combined owner listening and visual acceptance plus protected exact-head qualification before production.
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Shared distance cadence, terrain cues and eight canonical interactions, preserving scene transitions and saves.
---

### SOUND-06: movement and environment pass
- **Four terrain hoof contacts:** grass, paved stone, timber and sand. Every contact is based on actual displaced distance of the active world-player Arcade sprite and uses its real velocity, not keypresses or idle animation. A 10Hz sample (existing spatial ambience cadence), 76px stride and minimum 220ms interval limit work; idle, collisions, scene replacement, teleports, stale/hidden frames and muted/disabled effects don't create catch-up contacts. Legitimate rendered movement is still counted on slow frames. One lazily cached native audio element per surface, at most one active contact; missing assets silent, no generic repeated beep. Effects/master sliders govern hoof volume (0.36 coefficient); mute/hidden cancel playback.
- **Surface selection:** canonical Sunbeam road/plaza structure (stone/grass), canonical beach boardwalk/shore movement classifier (timber/sand), cavern stone and usual cottage/room timber, outdoor default grass. Approximate designed terrain, not a pixel-level painted texture/material sampler. Unknown/minigame/race contexts stay silent; race effects remain separate. The existing BeachTransportArt public surface contract is unchanged; shared pure BeachSurfaceGeometry preserves identical movement-speed and rendered-path calculations and prevents visual code entering startup.
- **Six interaction clips, eight exact targets:** exact existing IDs for fountain splash, sitting at village bench, Sunbeam chime, playground slide, seesaw and climbing frame. Rainbow Meadow puddle reuses splash; beach driftwood shell chime reuses ring. Authored path present activates cue; otherwise existing UI acknowledgement. Door, friendship, discoveries, reward and Grotto tones, music, voices, saves and mechanics remain unchanged. No new music.
- **Assets:** all 10 original ElevenLabs clips in `public/audio/sfx/world/` verified against bounded batch manifest. Normalized final durations: hoof-grass .320s, hoof-stone .245s, hoof-wood .270s, hoof-sand .320s, fountain-splash .520s, village-chime .485s, playground-slide .335s, playground-seesaw .445s, playground-climb .085s, bench-sit .380s. Climbing cue is especially brief and requires actual owner listening; no replacement generated. See qualified manifest for exact hashes and decoded peaks/RMS.
- **Files:** AudioWorldManager.ts, VerticalSliceAudio.ts, audioBindings.ts, FootstepCadence.ts and unit test, WorldSoundEffects.ts, WorldFootstepSurface.ts, BeachTransportArt.ts and BeachSurfaceGeometry.ts.
- **Review checklist:** walk grass in Glade, paved road in Sunbeam, timber and sand in Starlight Beach. Optional cottage wood and Grotto stone. Hold against boundary, stop moving, switch scenes, mute while moving; only actual contacts and no late footsteps. Tap/click-to-walk uses same displacement contract. Interact with six village objects; also splash Meadow puddle and ring beach driftwood chime; hear the respective effect, not a generic UI tone. Verify sound is distinct and suitably quiet under ordinary music/effects levels. Compare original movement responsiveness and quest/save behavior; no gameplay change intended. Native-device audio aesthetics and subjective balance require David/Eleanor listening; test route qualification is technical only.

Native proof: actual grass and paved-route playback, idle and blocked movement assertions passed. Beach diagnostic spawned at a west transition and left the scene, so use the safe boardwalk east of the threshold (around x400,y1130) for listening. Village secondary Splash prompt overlaps the Make a Wish primary keyboard interaction; native keyboard fixture did not reach a splash audio assertion. The eight exact event mappings passed unit checks; direct camera-aware taps, beach/wood/sand and subjective levels are explicit owner checks, not claimed native successes. No new provider requests.

## Follow-up route qualification (1 January 2027)

Actual native movement on the Starlight Beach boardwalk and sand now confirms different authored hoof clips, plus the Cottage wood cue and one cached clip per surface. The secondary Splash action previously shared the primary Make a Wish anchor and was not independently reachable from the keyboard. Its interaction now uses the existing authored side-pocket anchor, leaving the primary wish unchanged. Native movement into that pocket presents Splash, and activating it emits exactly one playing water cue. No new media, reward, save or art changes.
