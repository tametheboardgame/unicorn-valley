---
id: VALLEY-WP08B
title: World art and interaction quality
status: waiting_human
autonomy: amber
depends_on: [VALLEY-WP08A]
parallel_safe: false
human_gate: Representative Woods visual review, combined world review and separate release approval
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Outdoor and race lodge art, tap navigation, Fern, Grove lighting, Tiny Tracks, gateway and landmark visibility, disposable preview, startup and texture lifetime.
---

# World art and interaction quality

World stream, 29 December 2026. [Valley roadmap](../R6.5-VALLEY-STORY-AND-COMPLETION-ROADMAP.md) · [WP08 handoff](VALLEY-WP08-AUTONOMOUS-HANDOFF.md) · [Approved interiors](VALLEY-WP08A-LOOKOUT-AND-HOMES.md).

David approved the lookout and three homes visually on 28 December. Every playable area now needs to meet that standard of detail and care. Use the rooms as a benchmark while preserving each place’s character. The Woods are the first outdoor example for review. This is a partial WP08B checkpoint. The remaining artwork, WP08C quest audit, WP08D Bag and WP08T whole-Valley checks are still open. Keep Candylane at its later design gate.

## What each location needs

- A child can recognise the place and its main activity at normal play size. Distinct shapes, lighting, paths and small details help her navigate before she reads a label.
- Give an important interaction a visible response in the world. Keep the original discoveries, prices, rewards, unlocks, schedules and save data. Provide a still alternative to movement.
- Compare the same approach in game before and after work. Check the whole journey including exit, return, repeat, cold Continue, touch in both orientations, HUD clearance, companions and the view behind foreground art. Check the relevant daytime and evening states.
- Record each location as inspected, changed and retested, or retained with evidence. An entrance screenshot alone never clears a location. Test performance and texture disposal on revisits. Keep physical device review distinct from browser emulation.

## Area register

This inventory follows the scene manifest, room definitions, race hubs and shared mini-game catalogue. Only the four approved interiors have owner visual acceptance under this programme.

- **Whispering Woods and Firefly Grove** are in progress. Cover the Brook entrance, Pipkin, Mooncap Grove, race lodge, Tiny Tracks, hollow log, Glowfern Arch, Lantern Clearing, Fern, ring and the Beach boardwalk. Include both states of the Grove.
- **Crystal Brook** is next. Entry, middle and eastern captures show flat parallel bands of water, large empty banks and isolated crystals. Use the water as a guide to the crossing, Grotto and cup. Preserve the actual shallow and deep water boundaries, cascade access and bridge footprints. Review Crystal Grotto, Echo, Crystalarium, the Hornsmith workshop and its side door together.
- **Moonflower Glade** entry has flat fence and tree shapes and little depth between the garden and path. Review the garden gate, farm, flowers, pond, Hollow Tree Nook, player cottage, egg and hatch, decoration and styling rooms, friend visits and return. Preserve the approved seeds and growth cues.
- **Sunbeam Village** entry relies heavily on signs across a large clearing. Connect the streets to Willow’s garden, chess plaza, bakery, Twinkle & Thread, the Story House entrance and the three cottage fronts. Check the shops and service counters inside. Preserve approved Rosehip, Bluebell and Sunpetal rooms. Dot owns the reader and new books under #456. Route any reading issues to that stream.
- **Rainbow Meadow** entry shows a detailed den beside sparse verges and rectangular signposts. Cover the pond, practice and match areas, fairways, Mane Attraction and salon, race entrance, waterfall basin, windmill exterior and bell. Preserve the approved lookout and its quest.
- **Starlight Beach** entry has a long bare stretch of decking. Review the shore, Shell Cove, Coral, Skipper, pier, beach cup, both floors of the arcade, ticket counter, vending, prize display and return. Retain the quality of the accepted arcade while checking every transition.
- **Coral Picture Hunt** needs all ten paintings checked at play scale. The five paired bay files use individual crops and find coordinates in CoralPictureHunt.ts. Check each silhouette, legs, hooves, object count, source crop, clue thumbnail, tap position, found circle, level overlay and notebook completion. Coordinate with the separate input checks in #455. No picture is signed off here.
- **Cups and transport** cover all four hubs, every event and variation, podiums, Nova tutorial, Rider Trial, Victory Café, cart shop, train, Grand Finale room and venue, gallop, surf, kart and champion ceremony. Check nameplates and scale at speed, return gates, control hints and equipment.
- **Activities and Just Games** cover Rainbow Disc, chess, Wobbly Cake, Pond Leap, Firefly Lantern, Crystalarium, Coral beachcombing, Pearl Pitch, Starlight Reels, Cloud Claw, Pier Puck, Tidepool Billiards, Pier Pulse, Lantern Darts, Moonlight Maze, all six Moonbeam Golf holes and Critter Crossing. Inspect the world entrances, actual boards, results and return paths. Hand shared game changes to their owner.
- **Shared screens** cover title, loading, maker, HUD, menus, dialogue, settings, shop, Bag, Map and Wonderbook. Record findings in their package. Keep the Bag review in WP08D, verify journey guidance in WP08T and retain the final map redesign for WP09M.

## Scope and ownership

The World draft builds on [#453](https://github.com/tametheboardgame/unicorn-valley/pull/453) at `8317d801` including main `3a9b0b48`. Main includes #452 and #454. The new work uses the same scene-owned drawing tools as WP08A. No catalogue, reader, book, economy, mini-game rule or save schema changes. The Firefly Lantern post is a world launch point only. Keep both World drafts out of production until authorised. Reconcile #453 and current main before final qualification.

## Representative review

[Whispering Woods tour](https://14176b18.everhorn.pages.dev/?diagnostics=1&visit=woods) · [Draft #457](https://github.com/tametheboardgame/unicorn-valley/pull/457)

Choose **Follow Fern**. Tap the lantern among the ferns, then the waiting fireflies above it and the arch to the right. In the Grove, touch the pool, greet the old tree, then watch the flower. Leave by the steps and return to see the lights. Reload to choose a different starting point. Try Mooncap Ring at sunset. The chooser uses a temporary player only on dev and preview hosts. Reloading resets this tour. Normal save and Continue checks use separate disposable browser profiles.

![In-game captures with the earlier view on the left and the new view on the right. Brook threshold, Mooncap Grove, Glowfern Arch, Lantern Clearing, boardwalk and Firefly Grove.](evidence/wp08b-woods.jpg)

### What changed and what failed during play

- One continuous path and side routes lead to the race lodge, the ring, the boardwalk and the Grove. Reused painted textures cover all 18 existing tree roots. The canopy at the ring hid the player, so nearby crowns now fade. The old rectangular Brook portal showed beneath the new threshold, so the old gateway retains only its travel behaviour.
- Mushroom lights, a startled beetle, ferns, tracks, the log and trail respond locally. The lantern in the ferns was treated as a second solid speaker. Fern herself is still solid. The new eastward route avoids her stopping point. Touch testing previously stalled at (2979, 902). The same walk now enters and returns to (3110, 902).
- The Grove uses fixed approaches beside the banks. The tree sends lights to the plant, the pool ripples and the bud opens with the saved story flag. Local effects replace full-screen flashes. Re-entry uses the original one-lantern reward and lit state.
- The first build emitted 113 JS files against a limit of 112. The small scene lifetime helper now shares the existing core module group. The resulting build uses 112 files and 544.8 KiB gzip for initial play against 560 KiB. No limit or test timeout changed.

### Local verification

- Format, type, lint error check, architecture, project contract, 106 policy checks, 1,319 unit tests across 219 files, production build, performance budgets and static smoke passed.
- The first 17 browser checks covered Woods boot, shared HUD, gateway art, path and lighting, Tiny Tracks and Fern. The second 12 include a repeat of the four Woods depth journeys, five recovery cases, two gateway checks and the new touch route. Both sets passed in Chromium Canvas. The saved journey checks the flower and lantern after reload. The new approach checks every Grove stop against every other stop.
- All 13 further lodge and regional browser checks passed locally, including the arch sign tap, player gait, all four course returns, Cup win and Continue with the saved trophy and best score.
- Also walked from Fern’s clue through the real gate, rippled the water, touched the tree, opened the flower and used the exit with emulated touch. Only the starting approach was positioned for that walk. Native tablet feel, owner outdoor review, full CI, wider areas and release remain open.

### Mooncap lodge

The previous interior still used a plain clearing and four empty arches. Each gate now frames a view of its own trail in a timber lodge. The shared course labels, trophy, plinth collision, progression, scoring, race gameplay and return points are unchanged. The enlarged tap areas in this room include the high signs and the exit. From the tour choose Mooncap Grove and tap the star on the door. Tapping the Mooncap Trail sign from the entrance walked the unicorn across the room and launched that race.

![The earlier and revised Mooncap race hub, at the same scale.](evidence/wp08b-lodge.jpg)

Verified the linked immutable Cloudflare preview from [`6fdeddb`](https://github.com/tametheboardgame/unicorn-valley/commit/6fdeddb67a764a6a6691a1d8782e63de284dae0c). All six starting points passed in an isolated Chromium touch browser with no browser errors. Played the quest in landscape, re-entered in portrait, checked the open flower and repeated interaction, used the sunset ring, crossed to Brook and Beach, entered the new lodge and launched Mooncap Trail from its sign. A pre-existing test slot stayed byte-for-byte unchanged throughout. This is the reviewed build candidate, pending David’s visual decision.

Across the three local browser selections there were 34 distinct passing cases. Both new journeys also passed using the default Chromium renderer. The gate and pool case took 42.8 seconds in the local software environment under the existing 45-second cap. Monitor the CI evidence. The earlier run on `23df4e2` was superseded. Full qualification and explicit release approval are separate from this checkpoint.

### Other areas inspected for the next pass

![Reference captures at normal game zoom. The six rows are described below.](evidence/wp08b-inventory.jpg)

- The top row follows Crystal Brook west to east. Preserve the water geometry and route joins. Give the banks, crystalline shallows and bridge landings more recognisable features.
- The next row covers the Glade, Village and Meadow. Keep the soft regional colours. Use different planting, verge shapes, lights and landmarks so that every junction has an identity.
- Beach, Moonflower Cottage and Hollow Tree Nook follow. The cottage’s plain floor and sparse furnishings stand out beside the three approved homes. Preserve room for furniture placement. The Nook needs distinctive objects near the existing interaction points, including the mushroom ring.
- Bakery, Twinkle & Thread and Grotto follow. The two village interiors need richer materials and a stronger sense of who works there. Retain the legibility of the Grotto’s instrument sequence.
- The salon, Hornsmith and Arcade have more distinctive palettes. Review props, empty floor space, close interactions and movement one room at a time. The Arcade capture came through the Beach door.
- The last row covers Rainbow Run, Crystal Cup and Beach Cup. Record the remaining gates, clubhouses, events and returns separately. These stills are an inventory of approaches, not a full review.

### Coral mapping check

Checked the ten current crops with makePicture before changing any art. All 118 possible target centres are inside their respective frames. For the outer found-ring edge, use the drawn radius of 0.62 times the item size plus 5 and half the 10 pixel outline. Sixteen possible rings extend past a straight edge of the clipped picture. The illustration pass should check these cases individually, including corners and circular clue thumbnails. This is a geometry finding, not a judgement on individual illustrations.

- Level 2 has Watering can, Cupcakes and Heart kite. Level 3 has Swimming turtle. Level 4 has Parrot and Purple starfish.
- Level 6 has Flamingo. Level 7 has Beach ball, Brass telescope, Owl by the waterfall and Seagull.
- Level 8 has Dolphin in shades. Level 9 has Panda with a parcel, Pink sailboat and Little crab. Level 10 has Pink present.
- Levels 1 and 5 passed the straight-edge check. All ten still need the anatomy, scene and play pass.
