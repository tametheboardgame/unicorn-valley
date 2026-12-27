---
id: VALLEY-WP07B-RACING
title: Rainbow Run Racing · Cup events, riding trails and Grand Final
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Owner preview acceptance before final testing. Separate release authorisation.
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: provisional
test_impact_scope: Course art, touch layout, trail gestures, Cup and Grand Final progression
---

# WP07B.3 · Rainbow Run Racing

27 December 2026. [Portfolio](VALLEY-WP07B-MINI-GAME-PORTFOLIO.md). Main d71e51fe. For practice choose Just Games → Rainbow Run Racing. Nova's first run remains Adventure only.

## Nine criteria

1. **Baseline**. At 1280 × 720 with touch, start Sunrise Sprint. The sound and fullscreen strip obscured Pause by 42 px. This also affected other regions. High priority for touch access. Apply the existing header clearance to tablet races. The [left and right views](wp07b/racing.webp) show the released and revised controls with an 8 px gap on the right. The original plain scenery also made regions hard to distinguish.
2. **Presentation**. Reuse four painted landscapes across the Cup, trails and [Grand Final](wp07b/finale.webp). The backdrop follows the course, with the pan suppressed under reduced motion. Keep the track, waves, obstacle silhouettes, rider, stands and score in front. Give trails converging verges and distance markers that match the region. Load only the required textures on entry and retain a procedural fallback when an image is unavailable. No new boot dependency.
3. **Challenge**. Keep Standard and Extra help. The latter gives jumps more room and a small boost with the same prizes. Switched help using Pause during six practice runs. First places on Sunrise, Mooncap and Moonlit Point Surf were reachable. Standard gave a closer challenge. These observations establish reachability, not a child win rate.
4. **Depth**. Retain all sixteen qualifying events. Meadow has Nova, Sunrise Sprint, Petal Parade and Meadow Ribbon Trail. Crystal has Crystal Cascade, Brook Bridge Run, Grotto Glow Sprint and Crystal Lantern Trail. Woods has Mooncap Trail, Mossy Hollow Dash, Glowfern Sprint and Firefly Lantern Trail. Beach has Shoreline Surge, Star Dunes Dash, Tide Pool Surf and Moonlit Point Surf. The Express and continuous gallop, surf and kart finale follow qualification. No new gates or grind.
5. **Regression**. [Twelve results](wp07b/race-results.webp) in Just Games after the visual changes. Repeated the [three trails](wp07b/trails.webp) with touch input and controlled time. Missed an obstacle, retried, collected 4/4, 5/5 and 6/6 and returned. Played the finale to third place in practice. Baseline Champion is on the left in the last pair, revised practice result on the right. On a disposable, qualified [Adventure save](wp07b/adventure-race.webp), ran all three legs in real time, finished third, returned and reloaded through Continue. One finish, eight Shimmers, prior Cup records retained.
6. **Learning**. Keep Nova's teaching run, the jump, duck and trick labels, the visible trail warnings, restart and pause help. Touch and keyboard remain supported. The two-thumb test sends real simultaneous contacts, holds for steering and releases both before the first obstacle. Its browser clock controls input timing. It does not set rider state.
7. **Replay**. Existing Cup standings, timed course bests, trail sparkles, airborne tricks and the three different finale disciplines provide distinct goals. A failed trail can be retried at once. Keep practice available before Adventure qualification.
8. **Outcomes**. Saw first through fourth, trail misses and clears, and the final standings. Preserve existing 30/15/8/0 Shimmers, champion trophy, kart and ceremony. No reward for practice. Preserve existing result and replay controls.
9. **Integration**. Same catalogue, manifest, event IDs, launch and return paths. The follow-up below corrects frame-dependent land jumps. Opponent pace, qualification, storage schema, economy and records are unchanged. Tests cover new and returning Nova saves, Cup gates and standings, surf tricks, trail release, Grand Final qualification, departure and return. Local observations use Chromium with simulated touch. Physical tablet observation is separate.

## Second playtest · 27 December 2026

The owner accepted the landscapes on 394d3641 and flagged detached pennants, plain flowers and flat courses. Reproduce by waiting at the start of Crystal Cascade until the field runs ahead. An old global decoration pass still added posts and circles at fixed screen heights alongside the course decorations. The four landscape files are unchanged.

[Track review](wp07b/terrain.webp) shows the new grid on Crystal Cascade, hills on Petal Parade and the level Meadow, bridge, woodland and beach surfaces. Captured from the desktop practice menu during the art pass. These images illustrate the new surfaces before the subsequent timing correction.

- Nova and the ten land courses now own their verges. Removed the race-only post-step decorator from boot. Pennants include the pole, shadows sit under the feet and local plants follow each slope. Painted gates, logs, rails, crystals and pickups share one on-demand sheet. The two water crossings keep separate plank decks. Competing name tags fade when the field bunches up.
- Only Petal Parade and Crystal Cascade roll. Petal rises up to 63 course pixels and Cascade up to 88. Their grids and finish lines stay level. Every permitted Prism Current entry and exit is at the same elevation. Rider pitch follows the hoof line when grounded. The camera stays level. Jumps, obstacles, boost strips, shadows and pickups use one height reference. No added inputs, speed penalty or progression gates. The two surf courses retain wave movement and use the painted pickups. The three riding trails and the Grand Final retain their separate controls and terrain.
- The first Petal test found no planted pennant on a rise. Spacing now leaves room between markers, obstacles and pickups, with a pennant on the climb. Verified both hills in a production browser build and checked fallback play with the landscape and prop sheet both blocked.
- The real Standard input sequence caught the first reed hurdle in a slow browser run. The same four inputs reproduced it at 24 fps in the simulation. Gravity was applied for the entire frame before moving the rider, shortening jumps on slow displays. The final step could also judge the landing beyond the obstacle. Integrate the established 60 Hz curve and sample the descent only as far as the trailing edge. Retain the input sequence, gravity, jump strength, obstacle sizes, timer, slowdown and assistance. Both the player and the field use the same calculation.
- The unchanged four jump points now clear without a shortcut at 20, 24, 30, 40, 50, 60, 90 and 120 fps. New controls compare the arc with each original 60 Hz tick while airborne and distinguish a genuine low landing from one beyond the obstacle. No timing or assertion relaxation.

Local validation passed 1,259 units standalone and 1,309 with the other eight WP07B branches. Both builds passed lint, architecture, type, policy, build, budgets and static smoke. Combined figures were 537.4 KiB initial, 31.4 KiB largest deferred and 112 chunks. The corrected production build passed both terrain checks and the unchanged Standard browser run, first place with no collision or shortcut. Earlier runs covered the Cup results, touch controls, new Nova unlock and reload. The returning-save run reached the unlock assertion and timed out during the final dialogue dismissal on a busy machine. See the portfolio ledger for isolated replay, draft checks and current head. All browser evidence uses disposable profiles.

Try Petal Parade and Crystal Cascade from Just Games → Rainbow Run Racing, with Sunrise Sprint as a flat comparison. Confirm the course detail and feel before final testing. Approval for the backgrounds alone does not close this checkpoint.

## First playtest and integration record

The first local combination with the other eight game changes passed the unit suite but exceeded the 32 KiB deferred chunk limit at 32.2 KiB. Removing redundant procedural scenery brought the largest chunk to 31.7 KiB. Checked the missing-image path by blocking the meadow texture. The combined build passed 1,297 unit tests, performance checks (112 chunks at the existing 112 limit) and static smoke. Keep the existing limits and rerun against any new base.

The countdown test reads the short Ready cue before inspecting the rest of the scene. Keep all existing control and readiness assertions. Engineering #433 remains independent. The portfolio ledger holds current results. Owner play, final qualification, immutable smoke, integration and release remain separate gates.

Standalone production build on d71e51fe passed 1,247 unit tests, budgets and static smoke, followed by nine focused Chromium play checks. The local combined race selection passed 28 of 29 first time. A trace showed the last two steering inputs delaying Duck until the rider struck the arch at 67%. Hold Duck once clear of the log at 53%, then steer at 59% as before. All four uses of the perfect-trail sequence passed on the racing build, including Cup victory, retry after a failed save, and free play. No timeout or assertion changes.

Slow download follow-up. On the d0be4835 preview, tapping Pause immediately could capture the temporary scene while the actual race was still downloading. Extra help then had no target. Once the course loaded normally the same route worked, including the result and return. Reproduced on a local production build by holding the deferred scene response. Gate the touch deck on the actual Run control. The new check failed on d0be4835 with Pause visible during loading. After the fix, ten focused race checks passed including early Pause, rotation, Nova, hybrid input, the Grand Final, missing image and two-thumb trail. Local validation passed again with 1,247 units. No gameplay or assistance changes.

## Follow-up checks on 53e02b47

The [playable build](https://8576379d.everhorn.pages.dev/) matches the local index, racing bundles and all five racing WebPs. Nova's returning-save hand-in passed on isolated replay in 39.2 s. The broader browser selection passed 19/21. One Nova portrait run missed the brief celebration frame. Crystal Cascade cleared every hurdle without taking the shortcut but placed second after the runner waited for GO and then sent Run. The balance check now holds the ordinary keyboard input once the starting grid accepts it, before waiting for GO. It still waits for the start, jumps at the same four distances and requires first place with zero hits and zero shortcuts. Both this check and the unchanged portrait case passed twice on the same build. This follow-up changes tests and evidence only. Preserve #433 separately.
