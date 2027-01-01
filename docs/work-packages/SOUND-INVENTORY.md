---
id: SOUND-00
title: Existing Everhorn sound inventory
status: complete
autonomy: amber
depends_on: []
parallel_safe: true
human_gate: Inventory only; subsequent asset and release decisions separately approved.
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Read-only baseline inventory for shared audio, world contexts, and dialogue candidate identities; measured against shipped assets.
---
# SOUND-00 Audio inventory — 1 January 2027

Read-only inventory of shipped main cd53762fcba41637513f64201dd704856dd32d91. World graphics drafts and future Candylane are not released; reconcile future text and audio changes before batches. All 15 MP3 files physically present, catalogue check passes, all decoded successfully in FFmpeg. No audio generation, provider downloads, extra spending, runtime changes or release. Provider selection: Suno only for original music; ElevenLabs for speech, ambience, effects and short cues. No Story House narration in scope.

## 1. Actual music and effects

12 music tracks, 22m 25s, three SFX, total 32,820,419 bytes (31.3 MiB). Seven of eight music contexts have authored themes; five other tracks are marked as playlists (see defect). All 15 files mapped to catalogue and binding IDs. Durations/levels are offline measurements of committed MP3s, not claims of aesthetic quality or actual device volume.

| Asset (existing catalogue path) | Duration | Role | Integrated LUFS | Decoded true peak dBTP |
|---|---:|---|---:|---:|
| music/crystal-brook/09 - Crystal Currents.mp3 | 2:33 | primary | -13.3 | -0.8 |
| music/crystal-grotto/10 - Echoes of the Crystal Cave.mp3 | 2:37 | secondary | -13.3 | -0.8 |
| music/moonflower-glade/02 - Morning by the Stream.mp3 | 2:17 | primary | -13.9 | -1.0 |
| music/moonflower-glade/03 - Moonlit Garden Whispers.mp3 | 2:18 | secondary | -14.4 | -2.0 |
| music/rainbow-meadow/07 - Meadow under the Blue Sky.mp3 | 1:42 | primary | -13.8 | -1.6 |
| music/rainbow-run/08 - Speedy Sprints.mp3 | 0:41 | primary | -15.3 | -2.5 |
| music/sunbeam-village/04 - Bustling Village Square.mp3 | 0:56 | primary | -14.0 | 0.3 |
| music/sunbeam-village/05 - Sweet Pastry Song.mp3 | 1:25 | secondary | -14.6 | 0.1 |
| music/sunbeam-village/06 - The Illustrated Map.mp3 | 1:30 | secondary | -14.2 | -0.5 |
| music/title/01 - The Four-note Path.mp3 | 1:33 | primary | -14.2 | -1.7 |
| music/whispering-woods/11 - Whispering Woodpath.mp3 | 2:03 | primary | -13.1 | 0.2 |
| music/whispering-woods/12 - Fireflies in the Ancient Woods.mp3 | 2:50 | secondary | -13.9 | -1.9 |
| sfx/discoveries/discovery.mp3 | 2.33s | effect | -10.5 | -2.6 |
| sfx/ui/ui-back.mp3 | 2.04s | effect | -16.2 | -1.3 |
| sfx/ui-soft-chime.mp3 | 0.16s | effect | n/a (too short) | -33.4 |

No failed decodes. Existing tracks mostly around −13 to −15 LUFS. Bustling Village Square, Sweet Pastry Song and Whispering Woodpath have slight decoded true-peak overs; review headroom on future derivatives rather than claim an audible fault. The 157ms UI chime is very quiet by peak; LUFS is not meaningful for that short clip. Discovery is louder than background tracks; listen in context. Preserve originals and confirm legacy track provenance and release rights before broader distribution.

### Context map and missing destinations

| Current context | Existing tracks | What to do |
| --- | --- | --- |
| Title / creator | The Four-note Path | Retain; consider sharing with Just Games and front-end. |
| Glade / Cottage | Morning by the Stream; Moonlit Garden Whispers | Reuse both; day/evening or rotation and quiet cottage mix. No new pilot download needed. |
| Sunbeam / interiors | Bustling Village Square; Sweet Pastry Song; The Illustrated Map | Reuse; route pastry music to bakery, map theme as appropriate. |
| Rainbow Meadow / Windmill | Meadow under the Blue Sky | Retain; assess ambience around pond, den, windmill and salon first. |
| Crystal Brook / Grotto | Crystal Currents; Echoes of the Crystal Cave | Make Grotto track play where intended; check Hornsmith and Crystalarium. |
| Woods / Nook / Grove | Whispering Woodpath; Fireflies in the Ancient Woods | Reuse; distinct Grove/Nook quiet variant or light action cues. |
| Beach / Beach Cup entrance | **None**; generic procedural music | First genuine music gap. Original coastal track is the first download candidate. |
| Race | Speedy Sprints (41 seconds) | Retain where appropriate; standard races share it, Grand Final calls RaceScene context explicitly. Give gallop, surf and kart meaningful variation. |

### Important engineering finding before spending credits

src/content/audioBindings.ts defines a playlist per context, but VerticalSliceAudio.restartSceneLoops() looks up only themeTrackId; playTrack() sets loop = true. Five secondary tracks are catalogued and available as explicitly chosen tracks, but Scene music does not rotate them. The binding unit test checks playlist lengths, not timed playback. First implement proper contextual playlists, intentional scene/area/day-night assignments, no unnecessary restarts within a shared context, completion/loop/crossfade, and preserve Chosen Track mode. Reuse existing music rather than generating replacements. Audio manager changes context only for mapped active scenes; unbound scenes may inherit earlier music or explicitly set an alias, not necessarily silence.

25 of 58 manifest scene keys have direct mappings (binding also lists R6VillageInteriorScene, whereas the registered key is VillageInteriorScene). Unmapped bootstrap/utility/modal/diagnostic/HUD scenes are not necessarily missing music; Bag, Map, settings, Story House reader should generally inherit or attenuate the current bed. Actual explicit aliases: Starlight Arcade, Grand Final Express/venue and rooms all call CrystalBrookScene audio; Grand Final race uses RaceScene. This is a priority architecture correction, not proof of silence. Most individual arcade and activities have no own mapping; audit each, choose intentional inheritance versus unique or grouped themes, especially Pier Pulse. No separate authored ambience category exists; global ambience currently uses a repeating soft procedural tone.

### Music download allocation proposal (not approval)

Prioritise twelve distinct accepted new tracks at most, with remaining download headroom. No download simply to hear a candidate; audition in streaming and retain only winners, check entitlement/usage before each download.
1. Starlight Beach daytime (first true gap).
2. Starlight Beach evening (only if first theme/ambience cannot serve both).
3. Starlight Arcade ground floor.
4. Upstairs/golf or quieter arcade.
5. Grand Final Express and station.
6. Championship Village.
7. Land gallop/race variety.
8. Surf theme.
9. Kart theme.
10. Grand Final victory / finale theme (short celebration cues remain ElevenLabs).
11. Crystalarium or shared gentle puzzle theme, only if existing Grotto track insufficient.
12. Shared playful activity or quiet interior track, after reviewing existing selections.

These are candidates, not a spending target. Preserve reserve for demonstrated gaps and future additions. Candylane music follows its design. Keep source masters privately with rights receipt; avoid assuming provider commercial use implies unlimited downstream sublicensing of raw assets in a public repository.

## 2. Sound effects and ambience (ElevenLabs)

15 semantic cues: three authored (select, back, discovery) and 12 with procedural fallbacks. Missing authored assets, **not** missing triggers:
- Dialogue acknowledgement, collect, quest-complete, friendship, door, decoration.
- Race countdown, go, jump, boost, impact, finish.

Eight per-object mappings use generic UI select: display stump, Meadow ribbon board, fountain, bench, village chime, slide, seesaw, climbing frame. Real sounds need stable bindings on successful actions. Do not play rewards on failed, duplicate, blocked actions. Initial production queue around 35–45 reusable cues (provisional pending event inventory/test):
- First 12 semantic fallbacks (12).
- Footsteps/hooves: grass, stone/wood, sand, gallop, landing (5 families, limited cadence).
- Region ambience: stream, birds/meadow, cottage fire, village, cavern water, woods/night, shore/waves, arcade/indoor (8 loops; select layers, crossfade, no duplicate loops).
- Environmental: fountain, chime, slide, seesaw, climbing frame, creak, splashes, foliage, magic sparkle (9).
- Activities: ball/puck collision, pocket/goal, reel click, claw pickup, vending, golf hit/cup, Willow planting, baking stir/sizzle, Crystalarium grow/merge/offer/wash (group and audition by stable event; some can reuse other assets). Preserve Crystalarium’s three existing tuned procedural resonances and optional quiet mode; decorative effects must not replace musically meaningful gameplay feedback. Pier Pulse rhythm timing remains authoritative. Expand racing surf/kart/finish effects only after checking actual implementation. Luma: small family of nonverbal optional sounds.

ElevenLabs costs vary by duration/model; estimate and use existing credits only. Check trims, levels, peaks, seams, muted play, limited triggering, stop on exit, no startup asset bloat. Playback needs real ambience layer rather than tone timer; review resource lifetime. Retain fallback until actual authored asset is decoded and accepted.

## 3. Voice acting inventory (ElevenLabs)

Static source traversal on main resolved **227 candidate occurrences**, 225 distinct speaker+text pairs, 39 normalised speaker names, 19,587 characters across deduplicated source text. Excludes three diagnostic Pip nodes (190 characters), player choice button labels, books, general system guidance and UI labels. NPC choice prompts are counted; some dialogue includes stage directions; production needs a spoken-dialogue decision, not blindly reading narrative. Conservative minimum, **not final voice clip count**: 20 direct runtime startShort/startChoice call sites, with finite dynamic variants, additional Championship visitors, conditionals and other pathways to reconcile. Preserve game wording/subtitles; voice only reachable current content. Duplicate text should not cost a second render. Legacy character: and resident: IDs need authoritative mapping, never infer identity solely from name.

| Candidate source family | Occurrences | Characters |
| --- | ---: | ---: |
| registered | 82 | 8,909 |
| resident-variant | 51 | 4,311 |
| resident-default | 85 | 5,830 |
| resident-quest-intro | 2 | 249 |
| inline-literal | 4 | 267 |
| visitor | 3 | 162 |

Registered dialogue: 81 line nodes plus one choice prompt. Stable registry IDs, speaker/line IDs present; short conversations reuse generic IDs world-conversation:short-line and world-conversation:short-choice and require semantic identities plus text-version hash. Never bind by generic ID or file line. Source map: [SOUND-VOICE-INVENTORY.json](SOUND-VOICE-INVENTORY.json); candidate list, not render manifest.

| Normalised speaker | Candidate occurrences |
| --- | ---: |
| Pip | 22 |
| Willow | 20 |
| Nova | 13 |
| Juniper | 11 |
| Maple | 10 |
| Marigold | 10 |
| Coral | 9 |
| Echo | 9 |
| Fern | 9 |
| Skipper | 9 |
| Tansy | 9 |
| Breeze | 8 |
| Pebble | 7 |
| Clover | 6 |
| Ripple | 6 |
| Cinnamon | 4 |
| Lumi | 4 |
| Milo | 4 |
| Poppy | 4 |
| Quill | 4 |
| Velvet | 4 |
| Bean | 3 |
| Bluebell | 3 |
| Copper | 3 |
| Lulu | 3 |
| Marina | 3 |
| Rosehip | 3 |
| Sandy | 3 |
| Shellby | 3 |
| Starling | 3 |
| Sunpetal | 3 |
| Daisy | 2 |
| Facet | 2 |
| Glint | 2 |
| Seaglass | 2 |
| Splash | 2 |
| Sundae | 2 |
| Sunny | 2 |
| Luma | 1 |

### Runtime dialogue reconciliation and missing sources

- Pip cottage ending and Sunbeam handoff: CottageValleyLights.ts and PipEggArc.ts finite egg/tree/Grotto clues (Pip and Echo same hints where spoken, distinct appropriate speaker). Recheck when story quests are final.
- Echo Crystal Song messages in CrystalGrottoStoryService.ts, Hornsmith tool/door state in CrystalGrottoScene.ts. Base list covers ambient Echo variants. Do not narrate every feedback banner.
- Marina ferry ticket purchase/status in AmbientPopulationWorldManager.ts; branch and price cases; exclude unbounded dynamic values or version bounded stable variants.
- Cinnamon, Velvet, Quill, Starling choice prompts and follow-ups, quest-dependent bakery lines; distinguish stage directions and option labels. Residence talk cycles already included.
- Cup hub hosts Sunny/Daisy, Facet/Glint, Shellby base lines and race tips/standings. Names and numeric standings text-only or pre-authored fixed variants; no live generation per player.
- Grand Final racers, visiting champions Aurora, Glimmer, Thistle, Sunburst, returning resident visitors, and Champions Welcome, Clubhouse, Victory Café, Unicart Showroom branch greetings in GrandFinalRailArt.ts, GrandFinalVillageArt.ts and GrandFinalRooms.ts. Map each speaker and quoted line before final counts.
- Luma: distinct nonverbal character, consider chirps/chitters. No child or real-person voice cloning; licensed voices or original fictional voice designs, lock cast ID and delivery notes, verify latest lines before synthesis.
- Explicitly exclude system notifications, inspect text, errors, choice buttons and eReader narration unless later separately approved; optional accessibility narration is separate.
- Voice controls absent today. Add independent voice toggle/volume, replay/skip; captions authoritative, no auto-advance dependence, cancellable voice on scene/line exit, no every-click repeat, optional ducking and no effect on other settings. Static compressed audio lazily fetched. Test spoken vs displayed text, mute and autoplay.

### Suggested delivery order

**SOUND-01:** Resolve playlist behaviour, context gaps, ambience/voice support and event manifest; preserve shared audio architecture and device/save tests. Establish private provider handoff and cost preflight; no generation yet.

**SOUND-02:** User-approved pilot using existing Glade music, a few ElevenLabs environment/event cues and two candidate fictional Pip voice styles; audition in actual game. If music pilot desired, prioritise Beach rather than replacing accepted Glade track.

**SOUND-03/04/05:** Batch music/ambience/SFX/voices by area and story priority. First voice pass Pip, Willow, Nova, Ripple, Echo, Fern, Coral and key story handoffs; cast once, then shopkeepers, residents, competitors. The 225 static pairs at ~19.6k source characters are an estimate floor, not an ElevenLabs credit quote. Model, revisions, sound durations, voices, licensing and actual allowance must be verified. Stop before cap; no overage. Avoid Suno downloads by reusing existing material and downloading only accepted tracks.

**SOUND-06/07:** Review batches, rights, optimisation, gameplay bindings, resource/loop/interrupt, normal tablet gameplay, protected CI and explicit release approval. Coordinate with World and Story House.

Audio catalogue check and offline decoding verified; no subjective listening or physical-tablet check during inventory. Proposed changes remain unimplemented.

