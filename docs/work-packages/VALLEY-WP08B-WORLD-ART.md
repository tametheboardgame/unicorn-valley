---
id: VALLEY-WP08B
title: World art and interaction quality
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP08A]
parallel_safe: false
human_gate: Woods approved, positive Brook and Grotto feedback, Glade and Nook visually approved, positive Cottage and Sunbeam Village feedback, resident, wayfinding, shop, Meadow and Beach reviews, combined world review and separate release approval
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Outdoor and race lodge art, tap navigation, Fern, Grove lighting, Tiny Tracks, gateway and landmark visibility, disposable previews, Brook art and interactions, resident disposal on rapid return, Grotto lights and workshop fitting, Brook and Meadow water, sign and support collisions, resident grounding, nameplates, portraits, branch signs, startup and texture lifetime, critter returns village scenery at camera edges, Glade and Nook atlas reuse, painted touch targets, bridge quest, shelf rewards, return and WebGL sprite sampling across texture slots. Cottage lighting, furniture, decoration, shelf, companions, visits, Glade return and Brook rendering. Sunbeam Village atlas, scenery bounds, shop depth, gate collisions, garden, fountain repair, touch tour and player gait. Bakery and boutique displays, product art, sale, fitting, reflection direction, perspective, clipping at the rim, touch framing, preview isolation, oven motion, routing around stationary shopkeepers and return. Western Meadow terrain, off-camera drawing, windmill quest, pond, motion preferences, salon mirrors, hairstyle changes and preview isolation. Meadow turf, story props, picnic choices, race approach, sign supports, Disc play and practice, water, wading, falling water and isolated visits. Beach exterior art, route markers, collision, shallow water, surf, return visits, the guest tour and browser renderer selection.
---

# World art and interaction quality

World stream, 2 January 2027. [Valley roadmap](../R6.5-VALLEY-STORY-AND-COMPLETION-ROADMAP.md) · [WP08 handoff](VALLEY-WP08-AUTONOMOUS-HANDOFF.md) · [Approved interiors](VALLEY-WP08A-LOOKOUT-AND-HOMES.md).

David approved the lookout and three homes visually on 28 December. Every playable area now needs to meet that standard of detail and care. Use the rooms as a benchmark while preserving each place’s character. David approved the Woods as the outdoor benchmark on 29 December. The same standard applies throughout Everhorn, including areas that already had an earlier polish pass. This is a partial WP08B checkpoint. The remaining artwork, WP08C quest audit, WP08D Bag and WP08T whole-Valley checks are still open. Keep Candylane at its later design gate.

## What each location needs

- A child can recognise the place and its main activity at normal play size. Distinct shapes, lighting, paths and small details help her navigate before she reads a label.
- Give an important interaction a visible response in the world. Keep the original discoveries, prices, rewards, unlocks, schedules and save data. Provide a still alternative to movement.
- Compare the same approach in game before and after work. Check the whole journey including exit, return, repeat, cold Continue, touch in both orientations, HUD clearance, companions and the view behind foreground art. Check the relevant daytime and evening states.
- Record each location as inspected, changed and retested, or retained with evidence. An entrance screenshot alone never clears a location. Test performance and texture disposal on revisits. Keep physical device review distinct from browser emulation.

### Resident and label checks for every area

Include earlier upgrades when revisiting these checks. Keep any issue open in the area register until it has been seen again in play.

- Inspect the first approach and return on foot, with the HUD and touch controls visible. Remove old title strips, world-space tutorial boxes and duplicate labels at their source. Keep native readable destination text attached to physical signs. Preserve essential clues in context and give non-readers a visual lead.
- Follow the full resident route. Check hooves against the floor and shadow, facing, foreground plants and props, nameplate clearance over horns and hats, and whether someone else’s label covers a face or destination.
- Approach from each side and tap the character. Check the name, portrait, dialogue, action button, personal space, keyboard access and the return after changing orientation. Check empty and occupied rooms separately. Keep gameplay and saves unchanged.

## Valley checklist

A tick records owner visual approval only. Keep physical performance and production gates separate. For every open row, compare the same approach before and after the pass, inspect the interior and both directions of travel, record interactions and follow the checks above. Existing work can be retained with evidence.

- [x] Rainbow Meadow, Windmill Lookout interior, bell, telescope and pennant.
- [x] Sunbeam Village, Rosehip, Bluebell and Sunpetal interiors, both occupied and empty.
- [x] Whispering Woods, both approaches, Mooncap Lodge, Fern, Firefly Grove and return.
- [ ] **Revised after feedback** Crystal Brook outdoors, from the Meadow gorge to the Woods, cascade, pools, ice bridges, cup gate, nursery, Echo and Grotto approach.
- [ ] **Positive feedback** Crystal Grotto chamber, Echo in both locations, singing pool, plinths, Crystalarium table, Hornsmith workshop, side door and returns.
- [x] [Moonflower Glade and Hollow Tree Nook](#moonflower-glade-and-hollow-tree-nook), stream and bridge, field, plots, closed gate, cottage frontage and routes. Visual approval on `a5418872`. See seed and return checks below.
- [ ] **Positive feedback** [Moonflower Cottage](#moonflower-cottage) interior, decoration, styling, egg, hatch, nest, companions, visits and return through the new doorway.
- [ ] **Positive feedback** [Sunbeam Village](#sunbeam-village), streets, plaza, playground, garden, all frontages and gates. Story House exterior only.
- [ ] **In review** [Sunbeam Bakery and Twinkle & Thread](#sunbeam-shops), interiors, counters, activities, purchase, mirror and return.
- [ ] **Positive feedback** [Western Rainbow Meadow](#western-rainbow-meadow), path network, Sunbeam entrance, flower circle, petal patch, butterflies, Windmill Lookout approach and Rainbow Pond.
- [ ] **Positive feedback** The Mane Attraction, frontage, salon, heart mirrors, style preview, purchase and return.
- [ ] **Positive feedback** [Rainbow Meadow fairways and falls](#rainbow-meadow-fairways-and-falls), den, routes, story props, picnic hill, practice and match spaces, race approach, gorge, waterfall and Brook connection.
- [ ] **In review** [Starlight Beach](#starlight-beach), shore, Shell Cove, dunes, pools, Moonlit Point, station, ferry, pier, residents, collecting, Arcade frontage and beach gates.
- [ ] **Next** [Arcade ground floor](#arcade-walkthrough), cabinets, counters, prizes, vending and stairs. Upper floor and all six golf holes.
- [ ] Coral paintings 1–10, individually, including the notebook, clues, found rings and replays. See the crop findings below.
- [ ] Raceways, all four entrances and interiors including the Crystal Cup clubhouse. Review 16 course presentations, alternate modes, podiums and gate returns.
- [ ] Nova tutorial, Rider Trial, Champions Welcome, Athletes Clubhouse, Victory Café, Unicart Showroom and cosmetics.
- [ ] Grand Final Express, arrival, rooms, venue, gallop, surf, kart, champion ceremony and journey home.
- [ ] Every activity and Just Games entry, in-world access and returns. Use the activity list below and the WP07B ledger, respecting separate owners.
- [ ] Title, Continue, loading, maker, menus, HUD, dialogue, settings, shop, Bag, Map and Wonderbook. Carry quest, Bag and integrated checks through WP08C, D and T. No Candylane implementation.

## Village and Brook performance

31 December 2026. Check the [draft run for 3e599683](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52828735618) before interpreting the earlier timing notes below. The village entry and movement gates passed in that run. The settled Brook p95 was 213.5 ms against a ceiling of 180 ms. Shard 3 also missed the first Swift target and shard 4 ran out of time at the completed Maple cake. The earlier Woods and Windmill failures did not recur. This draft includes main #471 at `7884c130`. Dot’s Story House files are unchanged from that revision.

### Changes and checks

- At the chess plaza the board and 32 pieces share one inlay. Each planter, the pinned notices, both sweets and the fountain medallion are painted at creation. The exploration HUD owns the one village title. Existing seats, signs, actions, doorways and blocking footprints stay in place.
- Check the western gorge, pool, gated grotto, eastern tree line and return. Distant groups and individual paintings can skip drawing without becoming hidden to interactions or losing depth. Rotated cameras and parent transforms fall back to Phaser. Each path fleck uses the same 12 × 8 surface. All paintings use the existing paint-before-registration path. The save reader, Vite grouping, render resolution and performance limits are unchanged.
- Swift previously advanced its test clock to a minute after boot, irrespective of the time spent loading. Freeze just ahead of the current browser clock at the untimed difficulty selector. Keep the game timer, real actions, target checks, save isolation and deadline. The Maple trace showed the finished cake and the final control checks. The unmodified portrait journey passed locally.
- On return, check the Glade and Meadow gateway sign supports behind the player’s name. The boards sort at the base of their supports, separately from the southern posts. The village check waits for the HUD and checks the chessboard and title in the same frame. It caught a leftover chess glyph which is now an illustrated pawn.
- On the #471 refresh, two initial timing misses occurred in Rainbow Meadow, a 602.8 ms transition hitch and a 234.1 ms settled p95. Earlier local misses also included the Glade baseline and village entry and movement. The Meadow now shares four hedge variants, three wildflower clusters and two trees. Each retains the authored position and depth. The nine textures were released after both exits in a fresh touch session. Inspect the Mane Attraction and windmill approaches, the southern frame and the east outlet. The wider Meadow visual pass is still open.

### Local evidence

- Compare the same draft and main combination before and after the changes. In a fresh 1024 × 768 touch session, before splitting the paths into 26 independently culled pieces, Sunbeam went from 940 to 720 objects and 91 to 42 text objects. The repeated visit had the same counts. All ten Sunbeam detail textures left the texture manager on both exits.
- At the Brook entrance, Canvas fills fell from 405 to 211 and image draws from 184 to 139. WebGL draw calls fell from 67 to 55 and the sampled frame buffer submissions from 1,193,038 to 1,069,012 bytes. The gravel adds one 96-pixel texture. These are counts from a local software renderer. Timings varied with contention.
- Comparing the refreshed production builds from the same 1280 × 720 camera positions, Canvas fills per frame went from 420 to 271 at Sunbeam entry and from 1,195 to 480 in Rainbow Meadow. The Meadow submitted 38 Graphics objects instead of 151. Same-frame Canvas comparisons with and without scenery skipping agreed at 54 positions per scene across Sunbeam, Meadow, Brook and Woods. These 216 checks isolate camera clipping from intentional artwork changes.
- The build at `6a5a5546` used 501.6 KiB raw entry and 556.8 KiB gzip across 11 startup chunks. Largest deferred chunk 31.4 KiB gzip, 111 JavaScript chunks in total. Static smoke checked 13 referenced assets.
- Transition, repeat-visit and movement checks preceded this Glade and Nook review. See the 31 December follow-up and measurements below. No production release.

### 31 December performance follow-up

[Run 52946779694](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52946779694) stopped at lint on `6a5a5546`. Two Meadow drawing callbacks returned game objects. Both now use explicit iteration. The full local lint, formatting and type checks pass. This run did not qualify browser performance.

The constrained tablet check also exposed slow Glade frames locally. Skip off-camera reed beds, garden plots, the oak, boundary trees and moonflower drawings. Keep the bloom clock, planting, seeds, navigation and interaction logic running. At the Glade entrance the same Canvas frame needed 600 fills compared with 828. All 54 Glade camera positions matched with culling switched on and off, bringing that comparison to 270 views across five areas. Seven Glade, gateway and Meadow checks passed, including the Pip and egg route through the Nook.

The updated production build used 502.0 of 520 KiB for the entry and 557.0 of 560 KiB gzip for startup. It retained 11 initial chunks, 111 JavaScript chunks overall and a largest lazy chunk of 31.4 KiB gzip. Static smoke passed. The smaller drawing workload does not establish that frame times meet the budgets. Confirm those in fresh CI before the Glade and Nook art pass.

### Measuring the remaining hitches

[Draft CI 52947935114](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52947935114) passed on `2d6e1081`, including 229 selected unit and 32 browser checks, static checks, build and performance architecture. Its browser selection did not include the two frame timing specs. The [playable build](https://c980a38f.everhorn.pages.dev/?diagnostics=1&visit=brook) matched the local entry page and five checked assets. The hosted Ripple, splash, Fern and Woods gate checks passed. Two Continue visits with a synthetic older save returned to the Brook. Swift practice and portrait Maple passed locally.

- Run the production transition and mobile movement specs together. The transition test now reports the Glade baseline, entry time, hitch and settled p95 for each completed sample, plus Sunbeam movement. The JSON attachment includes measurements up to a failure. The movement log identifies each device profile, pace and normal or constrained timing. All reporting runs after sampling in the test process.
- A serial comparison in local software Chromium using Canvas gave two passes out of four on each build. Main `7884c130` missed Sunbeam entry (1388.2 ms) and the phone Gallop worst frame (320.2 ms). The draft missed a Sunbeam movement frame (596.4 ms) and a tablet Gallop frame (264.7 ms). Different repeated runs passed those same checks. These measurements do not establish device performance.
- A separate trial baked 116 small Glade objects into a 480 × 368 texture. It lowered sampled WebGL buffer submissions by about 11% but added 176,640 uploaded pixels per entry and still missed two timings. Leave it out of the playable build. Preserve the two butterflies and the authored flower positions in the future art pass.

The [instrumented draft run](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52950401284) on `433024b5` passed the four transition and movement tests before the artwork changed. That result covers the earlier build only. Physical play and full release qualification remain open.

## Moonflower Glade and Hollow Tree Nook

31 December, one visual review on draft #457. [Same tablet approaches before and after](evidence/wp08b-glade.jpg). The left column uses the previous game build. The right column shows the cottage, bridge, tree and Nook with the same camera positions. Only the margins outside the game are cropped.

On the Everhorn preview open `/?diagnostics=1&scene=glade&visit=moonflowers&tour=1`. Reload to choose another stop. **Hollow Tree** starts the real clue sequence. Touch the spirals, listen at the bridge, then return and tap the lit doorway. **Inside the Nook** is a shortcut for inspecting the room. It does not grant the Star Jar. The preview uses the existing in-memory flower visit. Production saves, story requirements, destination points, colliders and rewards are unchanged.

- The stream follows a continuous painted bed. Planted edges and both bridge landings use the existing crossing. The surface, reeds, fish and moonflower growth remain separate. The garden gate is still closed. The entrance signs line up with their existing posts.
- The tree and bridge show the same three beats as the hanging root chimes. The open arch follows the existing quest state. The Nook has a carved shell and acorn shelf, a lit Star Jar, reading table, windows and mushroom ring. Furniture draws behind or in front of the rider. Responses light the touched objects. Reduced motion keeps the chimes and mushrooms still.
- A portrait tap on the chooser initially opened Settings behind it. The chooser now stops presses reaching Phaser. A second playthrough exposed a door hit area below the paint. Extended the direct touch areas over the gate, doors, shelf objects, threshold and chimes without moving interaction origins or increasing reach. The regression checks touch the actual drawings. Its first fresh-save run encountered Pip’s introduction. The test now reads all three lines and observes the existing close guard before tapping the spirals. Pip’s painted portrait was present on that 768 × 1024 run.
- On a 1024 × 768 touch viewport, tapped the spirals, bridge, revealed arch and Star Jar, left, re-entered, greeted the mushrooms and left again. Each of the four new atlas resources appeared once. A 768 × 1024 reduced-motion run touched the mushrooms, memory shelf, chimes and jar, returned to the Glade, checked the sunset bridge and entered the cottage by tapping the door. The existing storage sentinel survived both runs.

### Artwork and cost

Run `node scripts/artwork/moonflower/build.mjs` with the repository Playwright Chromium installed to regenerate all three independent atlases, including the later Cottage. Pass `glade` or `nook` for just one scene. The seeded plates are drawn offline at double resolution. No canvas painting runs on entry. A second bake reproduced all four files byte for byte. Phaser loads each atlas only when that scene is first needed. Exiting clears placements, keeping at most two new textures for reuse. Both Vite groupings, the save-read cache and paint-before-registration helper are unchanged.

- The two WebPs add 660 KiB for the Glade and 247 KiB for the Nook at first use, separate from the JavaScript budget. Together they occupy 4,818,944 pixels, about 18.4 MiB decoded at four bytes per pixel before any renderer copies. Confirm memory pressure on a physical tablet.
- In local software Chromium with touch and the Canvas renderer, Glade children went from 574 to 229 on first entry and from 576 to 231 on the second. The Glade had zero children on both exits. In the sampled moving frame near the tree, Canvas fills fell from 590 to 138 and strokes from 207 to 47. Image draws increased from 47 to 58. These are workload counts, not frame-rate estimates.
- Production entry was 499,934 of 532,480 bytes. The initial graph was 565,721 of 573,440 bytes compressed. The largest lazy chunk used 32,145 of 32,768 bytes with 111 of 112 chunks. All 13 static smoke assets passed. Keep device checks, owner acceptance and full release qualification open.
- Local checks covered type checking, architecture, project-state validation, formatting, lint, 1,348 unit tests, and 13 distinct browser checks across the environment, gateways, signage, touch and fresh-save quests. The added portrait check passed twice after the Pip sequence was included. The existing quest test still pushes against all three furniture colliders and the floor boundary. No thresholds changed.
- On this artwork the local tablet and phone walking and Gallop tests and the 30 Hz Continue test passed. The first local Sunbeam transition missed its 1,000 ms limit at 1,070.5 ms. The unchanged transition suite passed on retest with entry times of 558.6 ms for Sunbeam, 254.3 ms for Meadow and 323.9 ms for Brook. Settled p95 frame times were 25.8, 49.7, 42.3 and 84.9 ms for Glade, Sunbeam, Meadow and Brook respectively. Software Chromium is variable. Confirm the new build in CI and on hardware.

### WebGL sprite visibility

The portrait touch journey passed on the hosted build at `67078a3a`, but separate inspection in Chromium with SwiftShader found missing strips of Starlight. In the Glade after Pip, approach the tree at (2050, 900), return to (890, 1170), then watch the mane, body and tail while idle. Over 13 frames, the purple pixel count in the same 140 × 100 framebuffer window varied from 1,655 to 3,055 with the new atlases. Before the artwork it ranged from 3,051 to 3,063. The player stayed fully opaque with the same frame and texture throughout.

The pinned Phaser 4.2.1 Arcade shader compared an interpolated texture slot with an integer using exact equality. A rounded value could miss every sampler. The Vite transform accepts the nearest slot in both the development dependency build and production. It checks for the expected shader source so a vendor change prompts review. Texture counts, drawing order, quality and chunk groups stay intact. Revisit this when upgrading Phaser.

- On the corrected production build the same 13 samples ranged from 3,055 to 3,063 with no WebGL errors. Use these counts for comparison on this renderer only. Inspect sprites on physical hardware too.
- Both atlases stayed resident on return. No repeat atlas upload appeared in the WebGL trace. Other uploads on the Glade and Nook revisits totalled 81,311 and 24,709 pixels respectively.
- Reran the production transition spec and all four Glade interaction tests after the correction. All five passed. Sunbeam, Meadow and Brook entries took 977.0, 476.8 and 795.2 ms in this run. The Sunbeam result is close to the unchanged 1,000 ms limit. Continue checking timing in CI and on a physical tablet.

## Starlight Beach

[Compare six matching views on a touch layout](evidence/wp08b-beach.jpg). Open the Everhorn draft preview with `/?diagnostics=1&visit=beach`. Choose from twelve starting points, try Sunset, then reload for a fresh visit. The guest save exists only on the preview page. There are no quest skips, granted tickets or changes to the normal save format.

- Follow Driftwood Walk from the Woods. The planks meet at the existing joins and respect the original fast routes. Six signs and three pennants have solid feet. The illustrated rocks follow the existing obstructions. Check both directions through the gate.
- At Shell Cove, Coral has a shell table beside her route. The tap area includes both the original position and the shells at the top of the table. Pick up the spiral and visit the other shell sites. Find the tiny crab, step into the shallows and back onto the dry walk. The pool banks are painted before the water so the neighbouring pools meet. Wet hoof rings replace the dry contact shadow. The surf and light glints respect reduced motion.
- Walk through the ticket hall. Its clock roof and lettering fade together over the passage. The departure board still follows the ticket state. Visit the sandcastle entrance, walk the pier to the illuminated Arcade, inspect the island chart and check the closed ferry. Arcade interiors, race interiors, events and the Coral search paintings remain separate checklist rows.
- One WebP sheet with 38 frames loads on first Beach entry. Rebuild with `node scripts/artwork/moonflower/build.mjs beach`. The painter reads the route, seam, rail, station, pool and coastline geometry from the game. The sheet adds 3,788,800 pixels, about 14.5 MiB at four bytes per pixel before any driver overhead. Repeat builds gave matching hashes. There is no new canvas upload per frame or change to the save reader, chunk ownership or performance budgets.
- The first local Beach Cup sequence paused at the Race prompt after Shellby. An isolated rerun passed. Both modal closures in that test now respect the same 160 ms protection as the resident test and check that the underlying overlay or portrait has closed before pressing E. The timeouts and race assertions are unchanged.

### Beach checks

- The [Meadow run on f79a472b](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53269947937) initially missed the Meadow settled limit and timed out at Nova, Windmill Lookout and the portrait Maple sequence. All four passed locally on Canvas. The failed groups ran again on GitHub and reproduced the same four failures. Meadow measured 208.5 ms and 212.7 ms against the 180 ms limit. See the renderer change below.
- Type checking, formatting, lint, architecture, 1,372 source tests, production build and static smoke passed locally. Startup 543.4 of 560 KiB gzip, largest lazy chunk 31.4 of 32 KiB gzip, 111 of 112 JS chunks. Beach artwork is 685 KiB compressed.
- Walked into each of the six posts, checked wet and dry hooves at five positions and compared moving and reduced-motion surf in landscape and portrait Chromium touch emulation. The family save sentinel was unchanged. Physical tablet, final integrated CI and production approval remain open.

### Rendering and movement

Compared local production builds at 1024 by 768 with touch enabled. The earlier build is `f79a472b`. The four cameras follow a walk from Shell Cove and look at the pools, pier and station. The two return visits go through Title. Local measurements are diagnostic. The browser uses software rendering and the host is shared.

- On the cove walk, Canvas fills fell from 2,785 to 114 on the sampled frame and outlines from 1,159 to 92. Across all four views the median time spent rendering went from 8.0 to 12.3 ms before to 4.0 to 5.0 ms after (60 frames per view). The pier p95 frame interval was 328 ms. With the test order reversed and 75 frames per view, the pier p95 was 51 ms. Median render time was lower in all four views again, but frame intervals include time outside the update and render steps.
- In the matching software WebGL run the pier frame used 56 indexed draws and 865,326 reported buffer bytes, down from 98 and 3,470,250. The median pier render step fell from 42.7 to 16.4 ms. Full frame intervals still varied and were sometimes longer. Cold entry uploaded more pixels for the sheet. The repeat Beach entries used 128 texture calls and 105,908 source pixels each, down from 181 and 184,696. One sheet, one fetch, 276 scene objects and eight tweens on both returns.
- The original production transition test passed. Meadow entry was 476 ms with a 178 ms hitch and 57.3 ms settled p95. Mobile movement and 30 Hz Continue passed. In Glade, constrained tablet walking recorded a 279 ms worst frame on the first run against 250 ms. The rerun passed with a 190 ms worst constrained walking frame, 176 ms for Gallop. The unconstrained comparison also had long frames. Keep the real device check open.
- The 15-check local rerun passed including the physical Woods crossing, closed transport, ticket and train, Shoreline Surge, Star Dunes, movement on sand and wood, Coral and the Arcade return. The final touch change passed five checks including a tap on a painted shell to start the quest. Both verification and performance policy suites passed. This draft stays separate from Dot’s combined sound preview.

### Browser renderer selection

The same local Chromium installation accepted software WebGL and rejected it when asked to decline contexts with a major performance caveat. Before this change the six-frame software WebGL diagnostic sample in Meadow had a median frame interval of 355 ms. That short sample and the CI timing test measure different things.

- The existing Vite transform applies the browser’s `failIfMajorPerformanceCaveat` option to both names used by the pinned Phaser AUTO probe. No additional context is created. If the browser accepts WebGL, Phaser keeps it. Otherwise Phaser uses its Canvas renderer. This applies throughout the game, including on phones and tablets. No device lists, runner checks or quality settings are involved. Review both the probe and the texture-slot correction before upgrading Phaser.
- Both renderer tests passed including a real WebGL Beach start in an isolated page that explicitly exercises that path. The four failed CI scenarios passed locally on the production build using the standard Playwright configuration without renderer flags. Meadow settled p95 was 50.3 ms, portrait Maple took 27.6 s, Nova took 25.6 s and the Windmill quest took 23.2 s. No test thresholds, timeouts or quality settings changed.
- The earlier comparisons measure the new artwork on each renderer. Confirm timing in the new hosted run and on a physical tablet before release. The WebGL test here used a software renderer.

### Arcade walkthrough

[Two floors and the return to the pier](evidence/wp08b-arcade-audit.jpg). Entered by tapping the door on the Beach, inspected the lobby, tills, cabinet bays and vending machines, took the stairs in both directions, visited all six tee approaches and left by the pier door. Checked on an emulated 1024 by 768 tablet with a disposable visitor. The save marker survived. These are starting views for the next pass.

- Keep the wide paths, central orientation, ticket balance and door positions. The flat carpet, repeated bay borders and thin cabinet silhouettes stand out on arrival. The counter needs a visible display. Keep each game recognisable beside its neighbours and give the three reels clear differences.
- Keep the numbers and approach sides at each tee. The six greens need distinct detail tied to the actual obstacle at each hole. Keep the paths, top HUD, price information, companion route and downstairs landing clear. Check costs, prizes, vending, cabinet play, golf, return positions and both orientations before clearing these rows.

## Rainbow Meadow fairways and falls

[Compare the same five tablet views before and after](evidence/wp08b-fairways.jpg). Start the Everhorn draft preview with `/?diagnostics=1&visit=meadow`. Pick one of twelve stops, optionally choose Sunset and reload to start again. Only the three prepared picnics set the theme, readiness and cake quest in a disposable guest save. Picnic Hill shows the ordinary empty hill. The route works on development and preview hosts only.

- Follow the paths past the Spotted den and Rainbow Pond. The new grass, flower edges, stepping path, trail props and race rails frame existing destinations. The spotted roof, rescue, story requirements, return points and race entrances stay in place.
- Rainbow Disc has mown stripes, chalk lines, pennants, wooden signs and a practice range with three numbered hoops. The four feet of the signs block movement. Both gaps and the approaches remain usable. The five players still throw and catch at horn height. Reduced motion holds the pitch still.
- The hill now has a sunlit centre and a flower rim. Sunshine, Moonflower and Rainbow each have their own woven blanket, cushions, flowers and bunting. The basket, treats and Pip's compass sit on the cloth. Maple pauses further in from each host to keep her name clear of Marigold and Nova.
- Follow the stream into the same painted pool, step across six dry stones and approach the four curtains of water. Hoof ripples stop on the stones and the bank. The falls part immediately with reduced motion. The return side reuses the Brook's mossy ledges and crystal beds and checks the recess and light separately against the camera.

### Checks for this review

- [Western Meadow CI on 1ba4574f](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53163097447) missed the relative Brook limit by 0.06 ms (154.5 ms against 154.44 ms). Firefly Lantern and Windmill Lookout reached the test timeout. The Firefly trace included 11.6 seconds of real time for 1.77 seconds of simulated time. Both sequences completed locally. No timeouts, assertions, clock steps or budgets were relaxed. Retest on hosted runners before qualification.
- All 1,369 unit tests, formatting, lint, architecture checks, production build, startup budget and static smoke passed. Startup used 543.4 of 560 KiB gzip, 111 of 112 JavaScript chunks, and 31.4 of 32 KiB for the largest lazy chunk. Run `node scripts/artwork/moonflower/build.mjs meadow` to bake the 83 frames. Repeated bakes matched byte for byte. The single on-demand sheet grows from 387 to 679 KiB on disk and from 2.96 to 3.95 million decoded pixels.
- At 1024 by 768 in local Chromium with Canvas rendering, two returns via the title screen settled at 480 scene objects and 15 tweens each, down from 494 and 30. One Meadow sheet and one fetch across both returns. Comparing 54 camera positions with and without culling for 180 placements found no missing pixels.
- The four production transition and movement checks passed locally, including touch walking and Gallop at both speeds and Continue at 30 Hz. Meadow entry took 757 ms, worst hitch 219 ms and settled p95 48.8 ms. Brook took 449 ms, 243 ms and 62.0 ms respectively. The corresponding Sunbeam measurements were 301 ms, 61 ms and 40.6 ms, with 39.4 ms moving p95. Separate 120-frame samples on the pitch varied with runner load, including a 107 ms p95 interval. Physical tablet timing still needs measuring.
- Twenty focused browser checks passed including progression, the den rescue, Nova's conversation, Rainbow Run on three layouts, a scored Disc return, five practice throws, waterfall response, the two-way crossing, Firefly Lantern and the Windmill sequence. Added coverage for the wet and dry transitions, sign collisions and open centres, atlas coverage, host clearance and preview isolation.
- Walked into all four posts and through both gaps. Checked the three ready picnics, empty hill and curtain response on emulated touch layouts. Rechecked the pitch and falls in portrait with reduced motion. An existing browser save marker survived the visits.
- This remains a draft on the #474 integration base. Main has since advanced through #475. Keep the sound and Story House streams separate. Physical tablet review, owner feedback, full CI and release approval remain open.

## Western Rainbow Meadow

[Matched tablet views](evidence/wp08b-meadow.jpg) · [Previous shop checks](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53128030348)

The shop draft on `725e700a` passed the merge gate after retrying the WebKit job. Its first short landscape Glade visit timed out. No assertions or time limits changed. This checkpoint still needs separate review.

Use `/?diagnostics=1&visit=salon&tour=salon` on the Everhorn branch preview. A page-only guest has six Shimmers. Reload to start again.

- Walk across the heart mirrors and step away. Look for the same facing as the player, the curved edges gradually hiding the image and the reflection shrinking with distance. Tap Rosie, try hairstyles, cancel, then change a style for two Shimmers and check it in the mirrors. Walk out and re-enter by the sign with the scissors.
- Walk east past Breeze. Check the fence, bell, locked path and the steps after ringing. Visit the telescope and return to the door. Check the two hopping frogs and the lily pads, then try Reduced Motion. Walk back past the petal patch and butterflies to the Sunbeam sign.
- The terrain follows the Meadow map points. The bell uses its existing interaction position, the sign posts keep their original colliders and the open steps draw beneath hooves. The salon touch region now includes the scissors. The salon scene and creator share a single station sheet. One copy of the player's current frame moves behind three openings in the wall. The reflections need no additional camera, render surface or uploads during movement.

### Rendering and checks

- Rebuild with `node scripts/artwork/moonflower/build.mjs meadow` and `node scripts/artwork/moonflower/build.mjs salon`. Repeating the bake produced identical sheets and frame data for the Meadow, salon and Sunbeam Village. The 34 Meadow frames use 2048 × 1444 pixels, 387 KiB WebP and 11.28 MiB decoded RGBA. The four salon frames use 2048 × 724 pixels, 181 KiB and 5.66 MiB. Each scene loads its own art on first use.
- Local software Chromium initially missed Village entry at 1072.6 ms and constrained Glade walking at 157.4 ms p95. The unchanged repeat passed those checks but missed Meadow settled p95 at 128.4 ms against 120 ms. Meadow images now use the existing world scenery bounds to skip off-camera draws. Keep the original budgets.
- The production build, static smoke and architecture checks passed. Startup measured 545.3 KiB gzip of 560, largest lazy chunk 31.4 KiB of 32, with 111 chunks of 112.
- A 9 × 6 camera sweep in Canvas compared each view with drawing forced on for the same 67 Meadow pictures in the same frame. All 54 pairs were pixel-identical. Skipping the off-camera pictures saved between 17 and 64 image draws per view.
- 1,362 unit tests and 15 selected play tests passed. The new checks cover paid styles in the isolated guest save, atlas spacing and map scale, reflection movement across the three panes and the steps before and after the bell. In the final art review the bow covered the reflected face at close range. Raising it and lowering the reflection cleared the face. Replayed on 1024 × 768 and 768 × 1024 touch profiles. The existing save sentinel survived both visits. With Reduced Motion set, both frogs and the sails stayed still.
- The transition suite then passed. Village, Meadow and Brook entry took 856.4, 456.6 and 524.2 ms. The Meadow recorded a 150.2 ms worst transition frame and 93.0 ms settled p95. Phone movement and 30 Hz Continue passed. The separate Glade tablet profile missed its constrained walking limit again at 235.3 ms p95 against 92.5 ms. The isolated test passed with a slow 190.4 ms baseline and 125.8 ms constrained p95. These misses remain relevant to device checks.
- In the local Canvas comparison with the shop build, the Meadow went from 580 to 494 scene objects. Walking east from the salon, a sampled frame changed from 499 to 228 fills, 283 to 214 strokes and 59 to 102 image draws. Alternating Meadow, salon, Meadow, salon and Meadow fetched each WebP once. The same texture objects were reused. First entries from the diagnostic harness took 1112 and 955 ms, then 105, 105 and 127 ms for the three returns. The three 60-frame walking samples varied widely at 141, 321 and 209 ms frame interval p95. The reduced drawing count is measurable, but these software results do not establish smooth play on a physical tablet.
- Positive visual feedback received. Physical tablet play, full qualification and release remain open. Story House stays with Dot.

## Sunbeam shops

[Initial tablet views](evidence/wp08b-shops.jpg) · [Previous Village draft CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53015454838)

The Village exterior received positive feedback on `aa4d9310`. Its selected draft checks passed. The shop comparison starts with that work on top of main #474 (`cd53762f`). The Firefly test keeps the current input waits and the World clock and return checks. All four Firefly cases passed locally. No Story House content changes.

On the Everhorn branch preview open `/?diagnostics=1&visit=bakery&tour=shops`. The existing disposable Bakery visit supplies six Shimmers and sample stock. Pick a room and reload to reset. This tour does not grant quest progress.

- In Cinnamon’s Bakery tap the cupcake stack, switch to pastries and check the two locked specials. Check the two counters, recipe book and cake dome. Try a mixed sale and check the quantities after returning. The cake follows the reduced motion setting. Keep Maple’s existing recipe quest and Tansy’s discovery conditions.
- In Twinkle & Thread try Sunset, tap the ribbons, buy the Starlight Bow and walk to the mirror. Check both the fitting portrait and the reflection behind the glass after wearing and removing it. Return to the Village through the door. Check the same route with existing unlocks.
- Shop fixtures have separate layers at floor level with the original collision boxes and approaches. Touch regions reach up to the displayed goods. The camera shows more of the counters at the entrance. Cinnamon’s name clears the HUD before it appears. Shops and sale reviews share the same illustrated products. All 21 stock identifiers and the atlas margins are covered by tests.

### Shop rendering and checks

- Rebuild with `node scripts/artwork/moonflower/build.mjs shops`. The 2048 × 1518 sheet holds 65 frames, 581 KiB WebP plus 21.8 KiB frame data, 11.86 MiB decoded RGBA. The animation added 103 KiB WebP and 1.17 MiB decoded. Separating the glass from the frame added a further 6.6 KiB WebP and 64 KiB decoded. The first shop loads it. Both shops reuse it until the game closes. The homes, service rooms and library do not request it. A second bake gave identical files.
- Before the oven animation, at the same entrance on a 1024 × 768 touch profile in software Chromium, the Bakery went from 156 to 111 scene objects, 299 to 46 fills and 128 to 56 strokes per frame. Image draws rose from 25 to 42. Twinkle & Thread went from 114 to 96 objects, 103 to 51 fills and 78 to 57 strokes. Image draws rose from 21 to 30. Bakery → Village → boutique → Village → Bakery requested the sheet once. Returning gave the same object and drawing counts. These are rendering costs, not hardware frame rates.
- Local browser coverage includes opening from the street, counter dialogue, mixed sale and reload, Maple’s Wobbly Cake, touch navigation to the cupcakes and mirror, physical colliders, Bag, settings, book, Map and safe returns. The disposable touch tour preserved a pre-existing local save sentinel through buying, fitting and reload. Keep physical tablet review and production approval separate.
- The production build, 1,355 unit tests, architecture checks and static smoke passed. Startup was 546.0 KiB gzip of 560, with a largest lazy chunk of 31.4 KiB of 32 and 111 chunks of 112. Switching reduced motion on and off through Settings gave five, one and five distinct cake samples over three equal windows.
- The tablet and phone walking and Gallop checks passed, including constrained timing and the 30 Hz Continue check. Transition timing on local software Chromium varied without visiting either shop. Sunbeam entered in 537.4 and 597.9 ms. One Brook transition frame took 602.8 ms against the 500 ms ceiling. The next run stopped earlier at Meadow with settled p95 of 122.5 ms against 120 ms (48.7 ms on the first pass). Check against the previous build, CI and real hardware. All budgets remain unchanged.

### Oven and mirror follow-up

The [selected shop checks](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53121929780) passed on `940841d9` before this change.

- Turn both ways in front of the back wall in Twinkle & Thread. The reflection now moves across the glass with the player. It shares the player’s facing and appearance in the room and the fitting view. The camera eases down on the mirror side so the fixed Try on button leaves the player visible.
- Walk up to Cinnamon. Two layers of flame and rising embers share one sprite with 20 painted frames at 16 fps. Only the Bakery plays the animation. The flame holds its first frame with reduced motion and resumes on a settings change. No redraw or texture creation is needed to animate it.
- On a 1024 × 768 touch profile, five samples of the oven gave five different images with motion on, one with reduced motion and five after switching back. The mirror tracked both directions and the fitting portrait matched the player. The tour left the isolated save sentinel intact.
- All 12 selected shop browser checks passed locally, including physical collision, tap routes, touch clearance and fitting. The production build, architecture, format, lint, static smoke and bundle gates passed with existing lint warnings. Startup stayed at 546.0 KiB gzip. In a separate Canvas check, Bakery → Village → boutique → Village → Bakery reused the same texture with one WebP request. The Bakery had 112 scene objects on both visits, one extra for the fire. Timing under concurrent software rendering is unsuitable for a device performance claim.

### Reflection at the edge of the glass

In `0e09d994` the reflection faced the right way but stayed near the middle even beside the mirror. The room now uses the actual front of the stand, the width of the glass and the projected size of the player. The frame, bow and glints sit over the moving image. The fitting view still shows the whole outfit. The in-room image reuses the current player texture and gait. No per-frame painting, render target or extra download request is needed.

- Walk across the glass in both directions. The head or tail should appear first at the curved edge, with no part on the wall. Walk beside and behind the frame to see clear glass. Back away down the aisle. The reflection shrinks and moves towards the horizon.
- Check both Canvas and WebGL. Phaser 4.2 positions a cropped, flipped image differently on WebGL. The pivot adjustment only applies on that path. Check both facings on both sides, including the tip of the tail at x=1100 and the nose at x=1280, y=814.
- The touch regression checks the order of the silvering, reflection and frame, the edges, both sides, behind the mirror and three distances. Keep the fitting, camera and shopping checks alongside it.
- On the local build, seven lateral positions in both directions in each renderer gave 28 comparisons against empty glass. The sampled band across the reflection showed no changes outside the oval at a 14-level colour threshold. At x=1190 the projected widths were 140, 97 and 74 game pixels at y=790, 868 and 945. The shelf and frame artwork rebuilt identically twice. The initial bundle stayed at 546.0 KiB gzip against 560.

### Across the shop floor

The first hosted build (`90b6ae81`) passed the Bakery and boutique touch tour with an unchanged save sentinel. The same tour passed in portrait with reduced motion and in WebGL. Two more journeys exposed navigation problems.

- From the doughnuts, tapping the patisserie stopped at the side of the stand, out of range. The old destination was inside the navigation clearance around the cupcakes. Both Bakery counters now have a tap approach in the aisle between the cases and the stands. The physical boxes and interaction radii stay the same.
- From the ribbon wall, Velvet interrupted the route to the style desk. Include the occupied spot in the path search only while the shopkeeper is present. The existing resident system still handles physical contact. Other maps have no additional obstacles. Check the two Bakery crossings and the wall-to-desk route with one tap each.
- The continuous touch check opened bread, doughnuts, pastries, cupcakes, décor, ribbon wall and style desk. The new routes reached all seven without a second tap.
- The local comparison at the same settings missed the Meadow ceiling on the preceding Village build (126.7 ms). On the shop build Meadow passed at 64.0 ms and Brook missed at 166.8 ms. A separate run measured 123.5 ms at Brook. An 80-frame per scene instrumented walk through Village, Meadow and Brook requested no shop artwork. Keep the transition timings open for CI and hardware review.

## Sunbeam Village

[Compare matched touch views](evidence/wp08b-village.jpg). On the Everhorn draft preview use `/?diagnostics=1&scene=village&visit=willow-garden&tour=village`. Choose one of ten stops and reload to change starting point. Try Sunset at Twinkle & Thread or between Rosehip and Bluebell. Tap the basin for Splash, or use the action beside it to make a wish. This route reuses the existing page-local garden fixture. Normal travel keeps the player's actual story state.

- Shop signs hang from the eaves. The cake counter, ribbon window and book display have distinct finishes, with the three cottage doors matched to their paths. Review Story House from the pavement only. Its interior, books and release belong to Dot.
- The same sun design runs through the square, lights, sundial and fountain. The garden responds to planting and the basin to Pebble’s repair. The old emoji plaque, looping sparkle text and whole-screen splash flash are gone. Check reduced motion as well as normal effects.
- Both gateway signs and gateposts now block at their supports. The map tests check all eight roots, both through routes, the shop approaches and the fountain. The shop depth boxes now come from the actual layout. No change to destination triggers, quest requirements, save format or travel speed.
- Regenerate with `node scripts/artwork/moonflower/build.mjs village`. The offline painter reads the typed layout. The 49 frames share one 645 KiB WebP, requested on first entry. The landscape and district light washes form one continuous plate. The atlas stays available for returns, trading approximately 15.5 MiB of decoded RGBA pixels for avoiding further uploads. Smaller scene-owned paintings still use paint before registration and leave at shutdown. Village creation uses the existing checkpoint result for the garden and fountain.

### Performance and verification

- [Cottage CI on f06f7bf8](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53001248227) passed, including Brook settled p95 of 104.6 ms. Only shard three needed a retry. The Woods gallop reached speed and distance but the sample saw one pose. It passed twice locally before the change. Delayed frames spaced one whole stride apart can show the same pose repeatedly. Each player now advances at most one pose per presentation, without changing steering or simulation time. A deterministic test covers 210 ms gaps.
- The first village prototype missed moving p95 at 125.5 ms against 120 ms. After combining terrain, one local run missed the 1,000 ms entry limit at 1,271.4 ms. The Glade's constrained mobile runs also had intermittent long frames. Keep these observations separate from hosted CI. No thresholds or assertions were relaxed.
- In matched touch captures at entry, square and residential street, Canvas fills per frame went from 306, 373 and 327 on the Cottage build to 119, 124 and 118. Image draws rose from 62, 66 and 57 to 104, 120 and 103. On three visits the village held 245 scene objects after settling and fetched the atlas once. Before the final contact shadow, a local trace measured 679 ms on first entry and 84 and 60 ms on return. A trace with another browser running alongside took 4,030 ms, then 298 and 233 ms. Use isolated timing checks and CI for qualification.

- A repeated Brook check measured 128.5 and 213.9 ms settled p95 against 120 ms locally. A constrained phone frame took 253.8 ms against 250 ms, with a later walk at 328.8 ms against 270.4 ms. These prompted a check of the cost of static scenery. At the Brook entrance, 391 images recalculated their corners while only 88 were in view. Keep the last world bounds until position, dimensions, origin or rotation changes. Test every camera against its current view. Parent containers and rotating cameras still use the normal Phaser path.
- The final comparison covered 54 camera positions each in Sunbeam, Brook, Glade, Meadow and Woods. All 270 matched the same frame drawn without scenery skipping. Moving, resizing, rotating and changing the origin of a sample image refreshed its bounds. Touch tests confirmed the fish splash and the repaired chime in separate disposable profiles. Walking into all four sign supports stopped the player at y=899. The wider gait, shop, return and camera tests supplement the unchanged transition and mobile checks. Recheck timings against this draft head in CI. Physical devices, combined visual review and release approval are still open.

### High Street touch review

All ten stops opened on the hosted `2d7f0582` preview across 1024 × 768 landscape and 768 × 1024 portrait touch contexts. The storage sentinel was unchanged. At Twinkle & Thread the first pennant covered Starlight’s name. Draw the strings immediately in front of the canopy so the player can pass in front. The new H3.8 check at (1720, 422) reproduced the problem and passed with the corrected layer order. The sunset view was also checked visually.

- The local browser pass covered 51 walking, shop, village, home and Lookout checks. The mobile, tablet and 30 Hz checks passed on `2d7f0582`. Transition timing varied. A back-to-back check missed the 500 ms hitch limit on both builds, in Sunbeam at 564.1 ms on `f06f7bf8` and in Brook at 615.2 ms on `2d7f0582`.
- After the pennant fix the isolated production transition test passed. Sunbeam entered in 636.3 ms, with a 133.5 ms worst transition frame, 57.1 ms settled p95 and 51.0 ms moving p95. Meadow entered in 486.7 ms. Brook entered in 806.7 ms, with little margin on its 485.2 ms worst transition frame and 117.4 ms settled p95. Keep the original CI and physical tablet gates.
- The startup graph measured 546.0 KiB gzip against 560 KiB. In the software WebGL probe, geometry buffer bytes per sample frame at entry, square and residential street went from 1.81, 2.20 and 2.06 MB to 0.99, 1.07 and 0.91 MB. Draw calls changed from 63, 74 and 65 to 70, 80 and 58. The atlas costs more pixels on first entry. Software rendering cannot establish tablet frame rate.

## Moonflower Cottage

31 December, draft #457. David approved the Glade and Nook visually on `a5418872`. [Compare the doorway, fireplace and treasure shelf](evidence/wp08b-cottage.jpg) at the same three camera positions on a 1024 × 768 touch viewport. The right column is the new room. The only crop removes the margins outside play.

Open `/?diagnostics=1&scene=glade&visit=moonflowers&tour=cottage` on the Everhorn branch preview. Select sunset before **Willow visits** to see the light change, then tap Willow. Reload for **Come inside**, **Try decorating**, **The strange egg**, **Luma at home** or **Nova visits**. These stops use the existing page-local Glade visit. Their sample inventory, friendships, egg and companion flags exist only in memory. Real saves retain their own story and home choices.

- Carved posts, flower garlands, a lit threshold and moon inlays carry the doorway into the room. Day, sunset and night use the existing clock. Window light, firelight and varnish leave the player's wallpaper and floor visible. The shared location title is the only cottage title.
- The same illustrations appear in Room Style, Decorate and play. The shelf leaves room for a placed object alongside the full collection. A vase replaces the teapot when placed. The bed layers sit around the sleeping unicorn. The nest and shell show the egg's progress without a floating label. Luma and the two visitors have contact shadows. Keep reduced motion, walk targets, furniture collisions, reach and rewards unchanged.
- Tested painted mantel and shelf taps with a full collection, the back wall, sleep, decoration, style, window changes, egg and hatch, Luma's stay and follow choice and return visits. In the Glade, collected all three crescents by touch, then went in and out of the cottage. All 34 plants remained and the three seeds stayed collected. Checked that the existing browser save marker was unchanged.
- Run `node scripts/artwork/moonflower/build.mjs interior` under Node 24 with Playwright Chromium. The generator reads the catalogue and paints 88 frames including 46 decorations, furniture finishes, four egg stages and lighting. A repeat bake reproduced the same files. The atlas tests check catalogue coverage and a two-pixel gutter on each side of each frame. The 911,684-byte WebP loads on first use, 3,958,784 pixels or about 15.1 MiB decoded before renderer copies. Review memory with all three atlases on a physical tablet.
- In a WebGL trace across two visits, one image and one manifest request, no second upload of the room atlas, 30,895 other pixels uploaded on return. The direct visit had 129 children both times, down from 142. Neither exit left scene children. In one matched walking frame on Canvas, fills dropped from 164 to 66 and arcs from 450 to 228. Image draws rose from 29 to 48. In reversed-order software runs, first entries took 445 and 661 ms, returns 66 and 51 ms. Walking frame p95 varied from 36.8 to 152.8 ms versus 26.2 to 41.7 ms before. Check smoothness on hardware before release.
- Production entry 486,556 of 532,480 bytes. Startup 562,109 of 573,440 compressed bytes in 11 chunks. Largest deferred chunk 32,141 of 32,768 compressed bytes and 111 of 112 chunks. Static smoke checked 13 assets. Both Vite chunk configurations, the save-read optimisation and paint-before-registration path are unchanged.

### Crystal Brook timing follow-up

[Glade run 52959056036](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52959056036) passed five Chromium shards, cross-browser coverage, build, units and smoke. Shard four failed the transition test at Crystal Brook with a 142.2 ms settled p95 against a 141.345 ms limit. A local run also missed at 122.9 ms against 120 ms.

Keep all seven complete paths with their existing widths and depths. Bound the smoothed trails separately so that unseen trails can skip drawing. Use Phaser polygons to retain the triangulation of the three river outlines and two feeder outlines, including the spring return. No additional texture or change to water, collision or route coordinates. At the gorge, Canvas fills went from 211 to 187 and strokes from 150 to 138. WebGL buffer submissions fell from 1,069,012 to 933,310 bytes with the same 55 draws. Counts elsewhere vary with the view. Across 54 same-frame Canvas comparisons, skipping distant scenery left every pixel unchanged. A second comparison placed reference water at the original draw order. The five outlines matched all 54 Canvas views. In WebGL, eight views matched exactly and one pixel differed in the ninth.

- Two local runs before the Brook change missed a constrained phone timing. On the new build the phone and 30 Hz Continue tests passed. One tablet Gallop frame took 602.6 ms against 254 ms allowed. Meadow entry took 1,179.8 ms with a 631.9 ms hitch. These are software Chromium results. Neither the Glade movement test nor Meadow entry loads the Cottage atlas.
- On the isolated transition retest, Sunbeam, Meadow and Brook entered in 752.4, 658.4 and 472.8 ms. Settled p95 was 26.1, 107.0 and 81.8 ms respectively, under the unchanged 120 ms ceiling. Brook water and gorge return tests passed. Check tablet movement again and keep the CI and physical device gates open. No change to the budgets, deadlines or test expectations.

## Ripple at the shallows

On the #457 Everhorn preview open `?diagnostics=1&visit=brook` and choose **Ripple**. Tap her face or name across the stream. Walk around her to the other side, then try **Splash** downstream. The guest stays in memory. [Before and after](evidence/wp08b-ripple.jpg) compares the fork, bank, Woods entrance and Grotto approach, with the earlier build on the left.

- David’s screenshot of [7f821018](https://github.com/tametheboardgame/unicorn-valley/commit/7f8210183648dda42229e4ed3ef9c95bcada6668) showed a white tutorial strip and flowers under Ripple’s feet. A chain of pale stones leads through the shallow water to the shell. Splash carries the treasure clue. Fireflies show the route from the Woods entrance. The new sign faces use the existing mapped bases. Echo can pass beneath the Grotto lettering.
- Resident names now use the sprite’s scaled origin. The old half-height offset covered the eyes. Supporting residents share a small painted shadow at the hoof line. A low planted shelf frames Ripple, who turns towards visitors. Taps from a distance bring the player alongside her. Her conversation portrait reuses the same painted unicorn. Check Fern by the lantern and the residents inside the three homes as well.
- The scenes draw their signs at creation. This removes the repeated search for old scene text. Ripple’s interaction registration now changes with the available story markers, and the destination is resolved at tap time. The world retains the ENG-WP5 save and painting paths and both bundler configurations.
- The [previous draft run](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52733606599) showed the correct Grove feedback just after the last remote poll and the Windmill journey reaching its final Continue tap at 45 seconds. Both checks now observe changes in the page. Keep the original walks, taps, flags, rewards, time limits and reload checks.

### Checks at the fork

- Type checking, lint, formatting, architecture, verification and performance policies, 1,345 unit tests in 223 files, the production build and static smoke passed. First play used 554.3 KiB gzip across 11 chunks (560 KiB limit). The largest lazy chunk was 31.4 KiB gzip and the build used 111 of 112 allowed JavaScript chunks.
- Chromium at 1024 × 768 with touch, against the same locations on 7f821018. WebGL recorded 154 initial Brook uploads (previously 155) and 5.63 million uploaded pixels (previously 5.60 million). At the bank, draw calls went from 74 to 71. Walking east towards the shallows took 73 instead of 72. The new bank and guides bring Brook art from 42 to 45 textures, an extra 90,560 pixels. On two trips to the Woods and on exit to the title, zero Brook art textures remained.
- In Canvas, median update and render work was 21.5 ms when walking and 19.1 ms at the bank (previously 23.0 and 17.9 ms). The corresponding 95th percentiles rose from 54.1 and 30.4 to 70.6 and 70.6 ms on a variable software renderer. Two Brook returns took 393 and 227 ms. These are diagnostic samples. Check frame pacing on the physical tablet before release.
- All 16 selected Chromium journeys passed across runs. They included the nameplate tap, Woods sign, walking through the arch, immediate and portrait returns, resident portraits, bakery, lantern and all three homes and the lookout. A Windmill reload exceeded the 45-second test during concurrent checks. It finished in 23.4 seconds on the isolated repeat.
- Keep transition qualification open. Local software runs varied across both builds. The previous Brook missed settled p95 (138.8 ms against 120). The new build missed the Glade baseline on one run (186.2 ms against 180) and the Village transition on another (1,053.9 ms against 1,000). Do not change any thresholds. Check CI, repeated movement and real tablet pacing before production approval.

### Hosted touch review and Splash

The [0a56e973](https://github.com/tametheboardgame/unicorn-valley/commit/0a56e9737c0e6117d8ea14cf0f8223f6d4aef0f0) preview passed real touch events on simulated 1024 × 768, 768 × 1024 and 915 × 412 screens. Taps on Ripple’s face, name and body from both banks opened the painted portrait. Walking around her, stopping at the Woods sign, routing around it and entering the Woods kept the local save sentinel unchanged. A separate ordinary Continue and reload with reduced motion migrated a synthetic version 2 save to version 13, retaining Starlight, Crystal Brook and 18 Shimmers.

The Splash panel briefly obscured Starlight when tapping from upstream. Place the clue on the clear side of the water at activation and leave it anchored there. Check its edges against the player, name and viewport, including repeat taps. In alternating Canvas runs the transition test passed once on the integrated build, then missed the Village entry limit. Both comparison runs on 7f821018 missed the Glade baseline. Keep the performance gate open.

### Rescue checks and main refresh

- Reconciled the [Splash fix](https://github.com/tametheboardgame/unicorn-valley/commit/22a73cd82a2e5257849bb37a5f09bcae1cf0a63b) with main #465. All Story House assets and records match the released batch. The Splash layout passed four local touch approaches, both keyboard directions, repeated reactions and the build budgets.
- [Run 52790411728](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52790411728) showed both rescues completing. Position polls transferred about 540 to 710 KB per sample. Wiggle reached x 749 in the last trace frame and Pipkin was moving towards x 914. Check inside the page for exactly one visible critter at the same rounded destination within the original six seconds. Leave rescue behaviour, reloads and rewards unchanged.
- Sunbeam Village movement measured 181 ms at p95 on that run (limit 180). The two Cup journeys and Story House bookmark journey timed out. Retest those journeys without extending their deadlines. Preserve the separate physical performance and production gates.

### Sunbeam movement and scenery

- Both Cup journeys, both rescues and the bookmark journey passed on local rerun. The rescues also passed after moving position observation into the browser. Sunbeam movement still missed p95 before the camera change.
- A camera at the west entrance was submitting the chess table’s 101 parts even with the entire set off screen. Fifteen fixed groups now skip drawing when their full painted reach is outside the camera. This covers the table, shop fronts, homes, playground, Willow’s garden, flower beds and trees. Preserve their scene objects, depth, interactions and collisions. Unusual transforms use the original Phaser behaviour. If extending any art, check the outermost stroke including graphics children, shadows, text and roof ornaments.
- At each of 54 camera centres across six rows of the village, render the same frame twice, once with normal bounds and once with every group in range. At 1280 × 720, every Canvas pixel matched. Mean fill calls fell from 599 to 444 and arcs from 714 to 566. From three to ten groups were in range. This adds no textures. The startup bundle is 554.5 KiB gzip over 11 requests. The first local timing run with culling missed Village entry at 1,093 ms against 1,000. Retain the timing gate and repeat on a tablet.

## Water and waymarks

David flagged the joins and the walk-through Whispering Woods sign after [dd537656](https://github.com/tametheboardgame/unicorn-valley/commit/dd53765688f57b5d6e45685216888a4df67a760d). On the Everhorn Pages preview for #457 use `?diagnostics=1&visit=brook`. Try **Woods path** first. Walk into the sign from above and below, tap beyond it and check the shell on its left. Try **Upper spring**, **River fork**, **Reflection Pool** and **Meadow outflow**. Tap the middle of Reflection Pool from dry ground to look in. Use **Sunset** to check reflections under evening light.

![Before on the left and revised on the right, from the upper spring to the fork, Reflection Pool and the Meadow outlet](evidence/wp08b-water.jpg)

The upper channel folded across itself where the river doubled back. The two banks now curve independently round that bend. The small stream opens out at both ends. The outer banks stay beneath the shallows and the painted pool fades through the inlet. On the Meadow side the pool rim continues down both sides of the outflow. Its shallows, deep colour and shore follow the same bends. The stream, stone and ice crossings and the Meadow waterfall retain their original movement rules.

The three Brook signs now have solid stone bases. The Cup pillars and Grotto supports leave their centres open. Tapping the nursery or Reflection Pool directs the unicorn to an accessible bank outside the new solid footprint. The Meadow, Glade, Woods and Beach use small post or lamp bases. The boards above them can overhang the trail. Physics and tap navigation use the same map data. Keep the shell, Echo's route, arch returns and both ends of the Beach path open. No save, quest, Story House or progression change.

### Follow-up checks

- All 1,345 unit tests passed, including six new checks covering clearance and tap routes. The production world transition and frame budget passed on Canvas. All 17 focused Chromium journeys passed on Canvas, including the held direction and tap detour, bank tap, gorge return, portrait revisit and Echo's song through reload. Both new tests passed on software WebGL. The first sign test crossed the obstacle but missed its final sample by 0.046 px. Reading each frame inside the browser retained the 26 px tolerance and the same deadlines. The independent touch pass also tried the three signs from both sides, reached the shell, crossed the stones and east bridge, opened the nursery and walked through to the Woods in portrait. An isolated storage marker survived each visit.
- Type checks, formatting, architecture, policy, static smoke and production budget passed. Lint had warnings but no errors. The first split introduced an extra request for the small WorldScenery helper. Keeping it alongside InteriorPainting restored 11 initial requests and 111 total JavaScript chunks. Entry is 497.5 KiB raw, initial delivery 553.1 KiB gzip and the largest deferred chunk 31.4 KiB gzip. The save reader and paint-before-registration path are unchanged.
- Compared local production builds of dd537656 and this pass at 1024 × 768 with touch. Walk, inspect the fork and the Woods sign, switch to the Meadow outlet and alternate twice more before returning to the title. The fork and Woods submitted 72 and 70 WebGL draws on the sampled frames, down from 76 and 74. The Meadow outlet rose from 57 to 64. The new fork painting costs 35,332 pixels. The Meadow reuses four Brook designs totalling 80,208 pixels. Both visits released the water textures on leaving, with zero Brook surfaces at the title.
- Canvas median update and render time at the fork held at 11.6 ms. At the Woods sign it rose from 11.1 to 12.7 ms. Moving in the Brook went from 10.9 to 14.4 ms and in the Meadow from 14.5 to 14.2 ms. Warm Brook entries changed from 147 and 132 ms to 229 and 217 ms on Canvas and from 572 and 154 ms to 408 and 298 ms on software WebGL. These short samples are noisy. Verify back-to-back crossings and sustained movement on the target tablet before release.
- In the [previous draft run](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52727368467), the Firefly test clicked Endless 172 ms after choosing the game and Play 48 ms later. The trace ended with Normal still selected on the catalogue. The test now allows an input update for the rebuilt controls and checks the Endless instructions as well as the original Swift, pause, catch and save checks. The first local software WebGL attempts then lost time reading the paused game and one clock command arrived in the past. The test sets its clock before the round and batches the ten initial 64 ms steps before the first light. It passed on Canvas. Local software WebGL attempts passed the original failed catalogue step but exceeded 45 seconds during Swift. One reached the pause check. Keep the existing deadlines and verify the next CI run.

## Crystal Grotto and Hornsmith review

Use the #457 Everhorn Pages build with `?diagnostics=1&visit=grotto`. Greet Echo by the pool. Follow the gold ring to the broad blue, tall aqua and little lavender crystals in order. Each answer sets a light in the pool rim. Talk to the Hornsmith at the left and tap the open door. Try Star Tip with rose enamel, a gold band and a ruby. The mirror enlarges the actual horn. Leave by the arrow and come back to see it again.

[Compare the two playable builds](evidence/wp08b-grotto.jpg). The previous room is on the left in each row. The rows show arrival, the finished song, the workshop and the fitting. These captures use a 1024 × 768 touch viewport with the surrounding letterbox cropped out.

- The vault, lit seams and reflections, cut prisms, hanging lamps, numbered plinths, stepped exit and the 7 by 6 Crystalarium board follow the existing map. A still ring marks the next instrument. The lights follow quest progress, resume after reload and remain visible with reduced motion. Reduced motion also suppresses the camera flash and travelling glints. In ordinary play the short bursts use shapes instead of making a text texture for each glint.
- The crossed hammers over the door repeat on the workshop carpet. The furnace, tools, enamel bottles and six samples share the lighting. Both the samples and the magnifier use the equipped horn artwork. The mirror draws straight into the dialog canvas, avoiding a separate game texture on every change. The option buttons measure 46 by 44 CSS pixels and the selected values are announced.
- The disposable visitor originally had insufficient Shimmers and a blank profile name. The first funded fitting correctly hit the adventure-change guard. The preview now gives Starlight a name and 12 Shimmers, opens only the existing Grotto entrance and still requires the song and door conversation. No change to the five-Shimmer charge, atomic purchase checks, rewards, normal storage, map, collision or progression. Refresh resets only the temporary guest.
- In a reduced-motion touch run, played the song, cancelled a fitting, reopened with no previous edits, changed all four options, forged at 15 Shimmers, returned with 10, verified the ruby on re-entry and walked out to Brook. An existing storage sentinel survived unchanged. The fitting panel fitted at 1024 × 768, 768 × 1024 and 390 × 844 without internal scrolling. These are browser checks. A physical tablet and release still need owner review.

### Rendering and transitions

Matched instrumented Chromium production builds against the outdoor checkpoint `47c01623`. These samples cover the room art during movement and at rest, before the final guest fixture correction and the change to transient glints. They exclude the fitting panel. Neither renderer is a hardware benchmark.

- Canvas, 54 frames per sample. While moving in the Grotto, median game work fell from 6.3 to 2.8 ms per frame and the 95th percentile from 22.1 to 7.0 ms. In the workshop the same measures rose from 3.6 to 4.1 ms and 9.2 to 14.5 ms. A sampled moving frame in the two rooms respectively went from 754 to 61 and 166 to 64 fill calls.
- Software WebGL, ten frames per sample. The sampled movement frames submitted 666 KB instead of 1,059 KB in the Grotto and 653 KB instead of 917 KB in the workshop. Check real devices separately. Software frame pacing varied substantially.
- Entry costs more. Canvas cold entry to the Grotto changed from 470 to 495 ms. Warm Grotto entries rose from 43 and 47 to 134 and 158 ms. A workshop revisit rose from 49 to 95 ms. Software WebGL warm Grotto entries took 111 and 112 ms and a workshop revisit took 80 ms. Measure the door round trip again on the target tablet. Avoid a permanent cache.
- The scene owns 15 Grotto surfaces totalling 1,408,680 pixels or one 921,600-pixel workshop surface. The counts held across returns and fell to zero at the title. All use the ENG-WP5 painter. The floor omits 200 hidden rows behind the vault, saving 256,000 pixels per entry.

### Regression checks

The previous [combined draft run](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52621357417) reached its 45-second cap during the second telescope visit. The touch helper now projects against the canvas rectangle on the same frame as the settled camera. The camera tolerance, visibility margins, real touch sequence, reward and reload assertions and deadlines are unchanged. All four homes and lookout journeys passed locally. The Windmill replay took 17.3 seconds on the first Canvas rerun.

The transition test missed Sunbeam Village entry by 7.9 ms against its 1,000 ms limit before the new rooms loaded. It passed unchanged in isolation. Added coverage of the individual pool lights, their restored state, the magnified finish, touch sizes and the named preview's isolation. The final production build passed the unchanged budgets with 494.9 KiB raw entry, 551.6 KiB gzip for first play, 31.4 KiB gzip for the largest lazy chunk and 111 JavaScript chunks. Static smoke passed for 13 assets. Keep draft checks, physical acceptance and release qualification separate.

## Crystal Brook outdoor review

Use the #457 Everhorn Pages preview with `?diagnostics=1&visit=brook`. It offers thirteen starts using the existing preview-only, in-memory adventure. Tick **Sunset**, choose **Waterfall mist** and tap the cascade. Try **Ice bridges** and tap the singing crystals across the north bridge. **River crystals** leads to the pebble stack. Reload to switch stops. Normal progression and the real save are never prerequisites for the tour.

The river now follows its mapped bends with translucent highlights, lily pads and planted banks. Each crystal district has a different mineral garden. The nursery has five sockets aligned to the existing restoration stages. Both ice decks keep the original lengths, angles and landing points. The signs, six perimeter silhouettes, east crowns and Grotto arch share the visual language of the approved rooms and Woods. The physical rock and water colliders, quests, treasure rewards, weather conditions and exits stay in the existing systems.

Play exposed two issues. A tap towards the centre of the waterfall could stop at the upstream obstacle. The same action now has a reachable patch of bank and a target covering the painted falls. Its existing discovery condition also reveals a brief rainbow. Rapid re-entry between population updates could leave a resident referring to a destroyed sprite. The population and two local scene managers now dispose their state on shutdown. The usual inactive-scene cleanup still works.

### Cost and verification

The approved [ENG-WP5](ENG-WP5-PERFORMANCE-FOUNDATION.md) helper paints before registration. Scene shutdown still removes textures and clock listeners. Repeats share their first painted surface. Distant copies skip drawing without changing interaction visibility. The Woods paths cap the ends of continuous curves instead of tessellating every bend as a circle. The Vite configuration retains both painting helpers in `shared-ui-presentation` and the lifecycle helper in `game-core-shared`. Co-locating `InteriorPainting` with its painting dependencies brought a 113-chunk intermediate build back within budget. No performance threshold or save-read code changed.

[Before and after in play](evidence/wp08b-brook.jpg) shows the Meadow approach, northern bridge, Grotto approach, upper spring and Woods path. Each row pairs the earlier scene on the left with the new scene on the right.

Compared local production builds in Chromium at 1,024 × 768 with touch enabled. Both included #461, WP08A and the approved Woods, with the same painting helper. The control used the previous Brook. Sampled walking east from (950, 1320), the bridge at (2304, 1170) and the eastern bank at (3130, 1420). Switched Brook → Woods → Brook twice and then returned to the title. Instrumentation was local to the browser.

- In the last sampled WebGL frame at the bridge, buffer writes fell from 1,976,324 to 1,190,938 bytes. Walking east they fell from 2,089,108 to 1,299,438 bytes. The bridge required 74 draw calls, up from 67. These are geometry transfer costs, not a frame-rate measurement.
- Each visit used 41 Brook textures, 1,647,068 pixels in total (6.28 MiB of RGBA before overhead). Zero Brook textures remained after each exit. The two returns took 177 and 138 ms to first post-render on software WebGL, up from 55 and 93 ms. Repainting on entry costs time but bounds memory between areas. Track this on physical devices before release.
- At the bridge, Canvas fills fell from 964 to 407 and image draws rose from 47 to 193. Across 54 intervals the median game step through render fell from 13.1 to 8.3 ms, but median frame spacing rose from 28.7 to 36.7 ms in this sample. These short virtual runs cannot establish tablet smoothness.
- The build passed the startup budget at 551.6 of 560 KiB gzip in 11 chunks. There were 111 of 112 permitted JavaScript chunks. The largest deferred chunk was 31.4 of 32 KiB gzip. Recheck these margins before expanding another region.
- Lint, type checking, architecture, 1,338 unit tests and static build smoke passed. The new play contracts cover actual touch navigation to the cascade and bridge, a portrait revisit, a repeated scenery count and Echo on immediate return. In local Chromium with Canvas, 26 functional journeys passed together. The transition contract first missed the Meadow p95 limit (200 ms against 120), then missed Village entry twice (1,225 and 1,269 ms against 1,000). All three failures came before reaching Brook. A serial comparison on the same runner passed the unchanged contract in all three builds, first #453, then the Woods control and then this Brook build. Keep the earlier misses visible and check timings again at release. Hosted CI, physical device assessment, owner review and production are separate gates.

### Touch checks after the first build

The first combined test returned about 680 KB of scene data on every poll. On software WebGL, the failure screenshot showed the chime text but the assertion missed it. The new check observes the same visible phrases in the browser with the same six-second deadline. The route and the portrait revisit have independent tests under the normal 45-second limit. The cascade and chimes, portrait return and pebble stack, and rapid return with Echo all passed on local Chromium with software WebGL. The separate Hornsmith journey verified style persistence and the door return, and Echo’s song still opened the Grotto and survived a reload. The newer interior review is recorded above.

At `29b67d75` all 15 hosted starts passed (ten Brook stops, Fern’s complete Grove route, the three homes and Windmill Lookout) with an untouched storage sentinel. A separate non-diagnostic Continue test in reduced motion migrated a synthetic version 2 Brook save, preserved its 18 Shimmers and reloaded back into Brook. [Draft checks](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52619215389) passed on that revision. The subsequent [Sunpetal correction](VALLEY-WP08A-LOOKOUT-AND-HOMES.md#sunpetal-tablet-correction-29-december) follows #453. Qualify the cumulative head separately before release.

## Area register

This inventory follows the scene manifest, room definitions, race hubs and shared mini-game catalogue. The four interiors and the Woods have owner visual acceptance. David welcomed the outdoor Brook pass and asked to continue on 30 December.

- **Whispering Woods and Firefly Grove** are visually approved. Cover the Brook entrance, Pipkin, Mooncap Grove, race lodge, Tiny Tracks, hollow log, Glowfern Arch, Lantern Clearing, Fern, ring and the Beach boardwalk. Include both states of the Grove.
- **Crystal Brook** has follow-ups for water, solid props and Ripple at the shallows. The original entry, middle and eastern captures showed flat parallel bands of water, large empty banks and isolated crystals. Use the water as a guide to the crossing, Grotto and cup. Preserve the actual shallow and deep water boundaries, cascade access and bridge footprints. Review Crystal Grotto, Echo, Crystalarium, the Hornsmith workshop and its side door together.
- **Moonflower Glade** now has a painted stream, cottage exterior and gate, integrated planting, matching tree and bridge clues and a furnished Hollow Tree Nook. See the [Glade review](#moonflower-glade-and-hollow-tree-nook). Keep the first Pip portrait, which once showed a letter, on the cottage and egg journey checklist. Preserve the approved seeds and growth cues.
- **Sunbeam Village** now connects the fountain, garden, chess plaza, shops, Story House steps, three homes and playground. See the [village review](#sunbeam-village). Keep the three approved living spaces intact. Dot owns the reader and new books.
- **Rainbow Meadow** now has an illustrated western approach that includes the salon, flower circle, west gate, Windmill Lookout and Rainbow Pond. The road now crosses the full map. Keep the den, remaining verges, picnic hill, both disc areas, race signage, falls and Brook outlet open for a second walk.
- **Starlight Beach** entry has a long bare stretch of decking. Review the shore, Shell Cove, Coral, Skipper, pier, beach cup, both floors of the arcade, ticket counter, vending, prize display and return. Retain the quality of the accepted arcade while checking every transition.
- **Coral Picture Hunt** needs all ten paintings checked at play scale. The five paired bay files use individual crops and find coordinates in CoralPictureHunt.ts. Check each silhouette, legs, hooves, object count, source crop, clue thumbnail, tap position, found circle, level overlay and notebook completion. Coordinate with the separate input checks in #455. No picture is signed off here.
- **Cups and transport** cover all four hubs, every event and variation, podiums, Nova tutorial, Rider Trial, Victory Café, cart shop, train, Grand Finale room and venue, gallop, surf, kart and champion ceremony. Check nameplates and scale at speed, return gates, control hints and equipment.
- **Activities and Just Games** cover Rainbow Disc, chess, Wobbly Cake, Pond Leap, Firefly Lantern, Crystalarium, Coral beachcombing, Pearl Pitch, Starlight Reels, Cloud Claw, Pier Puck, Tidepool Billiards, Pier Pulse, Lantern Darts, Moonlight Maze, all six Moonbeam Golf holes and Critter Crossing. Inspect the world entrances, actual boards, results and return paths. Hand shared game changes to their owner.
- **Shared screens** cover title, loading, maker, HUD, menus, dialogue, settings, shop, Bag, Map and Wonderbook. Record findings in their package. Keep the Bag review in WP08D, verify journey guidance in WP08T and retain the final map redesign for WP09M.

## Scope and ownership

The World draft includes [#453](https://github.com/tametheboardgame/unicorn-valley/pull/453) through `53ef0f1d` and main through #471 (`7884c130`), including the engineering work recorded in #461. The Story House release, its stream record and root integration files come unchanged from main. The first refresh joined `5892bc9e` to the original #457 head `f31402e4`. The engineering preview was used for its reviewed painter adaptation only. The new work uses the same scene-owned drawing tools as WP08A. No catalogue, reader, book, economy, mini-game rule or save schema changes. The Firefly Lantern post is a world launch point only. Keep both World drafts out of production until authorised. Recheck both heads and the integrated diff before release qualification.

## Approved Woods review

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

Verified the linked immutable Cloudflare preview from [`6fdeddb`](https://github.com/tametheboardgame/unicorn-valley/commit/6fdeddb67a764a6a6691a1d8782e63de284dae0c). All six starting points passed in an isolated Chromium touch browser with no browser errors. Played the quest in landscape, re-entered in portrait, checked the open flower and repeated interaction, used the sunset ring, crossed to Brook and Beach, entered the new lodge and launched Mooncap Trail from its sign. A pre-existing test slot stayed byte-for-byte unchanged throughout. David approved this visual direction. His performance concern led to the separate [ENG-WP5 production release](ENG-WP5-PERFORMANCE-FOUNDATION.md).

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
