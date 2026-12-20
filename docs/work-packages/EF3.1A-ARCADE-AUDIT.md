---
id: EF3.1A
title: Starlight Arcade audit and Pier Puck preview
status: waiting_human
autonomy: amber
depends_on: [EF2.8]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: changed - pier-puck
test_impact_stage: provisional
test_impact_scope: Pier Puck practice and paid play, table loading, input, resize, results and return
---

# EF3.1A · The Starlight Arcade

[Play Pier Puck in free practice](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=pier-puck) on the branch preview. Try a bank shot with the pink star. In portrait you can also slide on the pad below the rink. Turn the tablet during a match, resume, finish a round and return to Games.

**Review decision** · Does the larger rink feel right, and is the extra control pad useful? The [Eleanor roadmap](ELEANOR-FEEDBACK.md#ef31--arcade-overhaul) calls for review of one representative game before changing the rest. This preview changes only Pier Puck gameplay presentation.

## Compare the same tablet sizes

[Landscape before and after](../evidence/ef3-1/pier-puck-1024.webp) · [Portrait before and after](../evidence/ef3-1/pier-puck-768.webp)

- Landscape at 1024 × 768. The playable ice grows from 576 × 325 to 982 × 554 CSS pixels. Its share of the screen rises from 24% to 69%.
- Portrait at 768 × 1024. The ice grows from 432 × 244 to 717 × 404, or 13% to 37% of the screen. The additional drag pad is excluded from those figures.
- Both views fill the screen with the harbour. The 720 × 406 physics surface keeps its aspect ratio. Neither goal moves relative to the puck. The scoreboard, serve and pause prompts, controls and results reflow outside live play or appear while play is stopped.

## Cabinet inventory

[Landscape contact sheet](../evidence/ef3-1/baseline-1024.webp) · [Portrait contact sheet](../evidence/ef3-1/baseline-768.webp)

Captured on the local production build of `42530504` in touch-enabled Chromium. The same 14 views appear in both sheets, left to right and top to bottom in the order below. There are eight game families across ten physical cabinets downstairs, plus six-hole golf upstairs. Two vending machines and the prize counter complete the service inventory. Captures show each representative game in play, including hole one and maze one. They are not evidence of completing every level or testing a physical device.

The original downstairs canvas is 1024 × 576 or 768 × 432, leaving 25% or 58% of the viewport outside it. Within that canvas the games reserve more space for titles, long instructions, balances and controls. Coordinates below are logical pixels from the game code unless marked CSS.

1. **Pier Puck** · 720 × 406. Direct drag, WASD or arrows. First to three, two tickets per player goal. Side scores consumed both wings. The new scoreboard moves above the rink, and stars and moons distinguish the sides without relying on colour.
2. **Tidepool Billiards** · 768 × 336. Drag to aim, set power and shoot, or use the keyboard. Eight shots, three balls, two tickets each. The power slider competes with a corner pocket. Give it a dedicated strip, enlarge the cloth and align the cue guide with the actual collision line.
3. **Cloud Claw** · 794 × 283 toy window and 660 units of rail travel. Lever or keys, three grabs, two tickets per delivered toy. The plush silhouettes overlap and the handle is small. Enlarge the glass, show grip and release clearly, and separate the chute from the pile.
4. **Pearl Pitch** · 1022 × 375 pool with 836 units of aim travel. Drag or steer, then pitch five pearls. A ring scores one and a centre hit scores two. Keep the moving target readable against ripples. Put the remaining pearls near the launch edge.
5. **Pier Pulse** · 578 × 408 outer board for two lanes, 706 × 408 for three or four. Two, three or four pads, three speeds and 24 notes. Two hits earn one ticket. The selectors leave large side gaps during play. Expand the lanes after selection and keep the hit line, touch pads and beat aligned.
6. **Lantern Darts** · 352 diameter target and two 288-wide meters. Lock angle then force by tap or key. Five throws, up to two tickets each. A larger target, one clearly active meter and a persistent landing marker should help players understand misses.
7. **Moonlight Maze** · 748 × 396 board allowance for 17 × 9, 19 × 11 and 21 × 11 grids. Swipe, D-pad or keys. Collect critters and get home for a two-point bonus. The last grid shrinks to 35-unit cells. Give the maze priority, move directions below it in portrait and distinguish the timer, shield and freeze powers.
8. **Moonbeam Mini Golf** · Already uses a full-screen dialog. Hole one measured about 889 × 463 and 768 × 400 CSS pixels. Drag to aim and set power, then putt. One Shimmer covers all six holes for one to ten players. Stroke totals replace tickets. Preserve the tutorial, handovers, gates and portals. Review Practice Green, Shell Bend, Tide Gate, Driftwood Run, Star Bridge and Moonbeam Finish together before adjusting the course framing.
9. **Starlight Reels, Easy** · Three 196 × 255 windows. Stop each reel by tap or key, two tickets per matching row. Base step 560 ms. Replace font symbols with illustrated icons and mark the winning row through all three windows.
10. **Starlight Reels, Medium** · Same windows, 385 ms base step. Keep the distinct cabinet colour, and show which reel stops next.
11. **Starlight Reels, Hard** · Same windows, 245 ms base step. Check legibility at full speed and preserve timing. Share one renderer across all three difficulties.
12. **Pier Fizz** · 996 × 606 panel, six drinks. Enter two digits then confirm. Prices and balance use tickets. Bring stock, keypad and the tray closer together in portrait. A jam must never debit the player.
13. **Moon Snacks** · Same shell, six snacks. Retest long names including Rainbow Glaze Doughnut and keep each code separate. Retain keyboard input, recovery and the Bag delivery check.
14. **Starling’s prize counter** · 930 × 576 panel. Four daily choices at 25, 100, 350 and 1,000 tickets. Some prize glyphs appeared as empty boxes on this runner. Check actual tablet fonts and prefer explicit item artwork. Keep stock, ownership and ticket checks intact.

## Proposed sequence after review

- Start with Billiards. It shares table physics and aiming risks with the pilot. Compare the same layouts and check every pocket and shot strength.
- Pair Cloud Claw with Pearl Pitch for mechanical animation, then take Pulse, Darts and Maze individually. Treat the three Reels cabinets as one family.
- Review the two vending menus and Starling with World. Check all six golf holes and player handovers separately. Recheck controller sizes, scoring, receipts, practice isolation, pause, return, reduced motion and performance at every step.

## Engineering notes

The canonical session, input keys, fee, receipt, AI and scoring remain in their original owners. The preview link selects Pier Puck once via Just Games on development and branch hosts. Ordinary production startup ignores it. The scene fits its canvas to the parent, pauses live play during rotation and restores the original size on shutdown. Resizing a result redraws it without settling the receipt again. Art is drawn into scene-owned textures at layout time. Reduced Motion disables the trail and scoring burst.

The first build exceeded the 32 KiB compressed lazy chunk limit. Grouping the table artwork and rules separately keeps constructors in the existing arcade bundle. The production build passes the original limits with 112 of 112 JavaScript chunks. Recheck grouping before adding more games. Do not raise the limits to fit a visual change.

## Checks and remaining work

The layout tests cover eight viewport sizes and off-pad limits. Browser coverage includes the paid receipt, keyboard and drag, two catalogue returns, portrait input, rotation and sandbox persistence. Review the actual preview on a physical tablet before broad rollout. Full release qualification, merge and production publication remain separate.

### Preview evidence, 20 December 2026

- [Draft #421](https://github.com/tametheboardgame/unicorn-valley/pull/421) is independent of the [EF2 review](https://github.com/tametheboardgame/unicorn-valley/pull/420). The first hosted build at `e097c2b3` opened straight into free practice. A browser touch test used the lower pad, rotated, resumed and returned to Games with no local storage changes or page errors.
- The first preview drew 1,228,800 pixels at 4:3. On a software-rendered browser the 95th percentile frame interval reached 50 ms in each orientation. The revised layout keeps the full-size rink and renders 1,108 × 831 pixels or its transpose. The backing surface never exceeds the original 1,280 × 720 pixel budget.
- For the repeat comparison, run the two production builds in the same headless Chromium with SwiftShader. Start free practice, press Space and sample six seconds of animation frames. Test main first in landscape, then the preview first in portrait. Both builds measured a 33.4 ms 95th percentile in each orientation, with median intervals of 33.2–33.3 ms. These short samples help detect regressions on this runner. They do not predict a physical tablet’s frame rate.
- The revised preview passed 1,155 unit tests across 204 files, TypeScript, build, static smoke, performance budgets and architecture checks. An additional local touch run reached the results, rotated into a phone layout, retried, exited and reopened. The canvas returned to 1,280 × 720 and practice created no save.
- All five targeted Chromium cases passed locally across the initial run and the paid-match rerun. During earlier failures with the test clock paused, the tap changed the button label but the first serve never appeared in the sampled frames. The revised paid-match test waits for the visible serve on the running game clock. It checks all four key directions, touch drag, pause, the same receipt on re-entry, the exact 0–3 result, settlement and return.

For the tablet playtest, try a direct shot in landscape and a bank shot in portrait. Check whether the pad makes the puck easier to see. Rotate mid-rally, resume and check whether the star stays under your control. These are the decisions needed before repeating this layout in Tidepool Billiards.
