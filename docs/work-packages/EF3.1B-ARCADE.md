---
id: EF3.1B
title: Starlight Arcade games, Moonbeam Mini Golf and prize counter
status: complete
autonomy: amber
depends_on: [EF3.1A]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: changed - platform
test_impact_stage: reviewed
test_impact_scope: Downstairs cabinets, six golf greens, vending, daily prizes, launch, receipt, input, resize and return
---

# EF3.1B · Starlight Arcade playtest

David approved the [Pier Puck direction](EF3.1A-ARCADE-AUDIT.md) on 20 December 2026 and asked for Tidepool Billiards first, then the rest of the arcade. On 21 December 2026 David accepted the arcade changes and authorised testing, merge and production deployment of [PR #421](https://github.com/tametheboardgame/unicorn-valley/pull/421). The pilot can be revisited at commit `169a5322`. The [EF2 documentation review](https://github.com/tametheboardgame/unicorn-valley/pull/420) remains independent.

## Start with Tidepool Billiards

[Open a free table](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=tidepool-billiards). Drag on the cloth, set the power and tap Shoot. Try rotating while the balls are moving. Resume should finish the same shot with seven left. The power control runs along the bottom on a tablet and up the right side when that gives the table more space.

![Tidepool Billiards at the same two tablet sizes. The previous table is on the left and the preview on the right.](../evidence/ef3-1/tidepool-comparison.webp)

The playable cloth at 1024 × 768 grows from 614 × 269 to 911 × 399 CSS pixels, about 21% to 46% of the screen. At 768 × 1024 it turns a quarter turn, from 461 × 202 to 293 × 669, about 12% to 25%. Measurements exclude the rails. The six pockets, three coloured balls, eight shots, collision model and two tickets per coloured ball are unchanged. The cue line uses the existing collision calculation.

## Cabinet tour

Each link opens a free Just Games session on the preview branch. These shortcuts require diagnostics on a development or branch host. Return to Games leaves the shortcut consumed. For the ticket economy, start Adventure from the [branch title screen](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/) and enter the arcade on Starlight Beach.

- [Cloud Claw](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=cloud-claw) has a separate lever and delivery chute. Line up a plush, release the lever and let the claw settle before dropping. Watch the jaws and any slip on the way to the chute.
- [Pearl Pitch](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=pearl-pitch) starts in practice immediately. Drag across the pool to line up the dots, then throw when the ring crosses them. The five pearls below the rail show what is left.
- [Pier Pulse](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=pier-pulse) starts on two pads and Slow. Try three or four pads, then watch the lane controls give way to the full track. Tap the matching pad as the note reaches the gold line.
- [Lantern Darts](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=lantern-darts) lights the angle and force meters in turn. Aim for green each time. The latest dart has a ring around its landing point.
- [Moonlight Maze](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=moonlight-maze) gives the grid its own space above the touch pad in portrait. Try swiping as well as tapping. Collect the critters, avoid the cloud and return to the stable. The three routes and their powers are unchanged.
- Starlight Reels has [Easy](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=starlight-reels&variant=easy), [Medium](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=starlight-reels&variant=medium) and [Hard](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=starlight-reels&variant=hard) cabinets. Stop the lit reel. Each complete horizontal match pays two tickets in Adventure. The visible windows still come from the same reel strips and step timings.
- [Pier Puck](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=pier-puck) keeps its approved rink and portrait drag pad. It now shares the pixel budget and drawing helpers with the new cabinets.

## Upstairs

[Moonbeam Mini Golf](https://agent-mg-ef3-1-pier-puck.unicorn-valley.pages.dev/?diagnostics=1&scene=moonbeam-golf) keeps the tutorial, solo round, pass-the-tablet turns, and one Shimmer for the whole group in Adventure. Try the new portrait scorecard, the pearl at Tide Gate and the paired letters on Moonbeam Finish. The course art uses the actual tee, cup, obstacle and portal data. The illustrated overview below uses the course renderer at a fixed instant. It does not represent a completed round.

![The six Moonbeam greens in course order](../evidence/ef3-1/moonbeam-course.webp)

## At the counter

Pier Fizz and Moon Snacks have twelve drawn products. Enter a two-digit code to highlight a shelf, then confirm with OK. The keypad moves beneath the shelves in portrait. Try 26 for Rainbow Glaze Doughnut. A jam leaves the balance alone. There is one payment callback per successful dispense, even across a resize.

Starling shows four prizes a day with artwork for the fifteen themes. The name identifies the exact item, including distinctions such as a Tide Turtle Mirror and a Tide Turtle Plush. There are still 300 items and four price tiers. The room, NPC dialogue, stock calculation, prices, save format and purchase service are unchanged. Coordinate these two World-facing menus with World before integration.

## Matched views

The same fourteen surfaces appear in [landscape before](../evidence/ef3-1/baseline-1024.webp), [landscape after](../evidence/ef3-1/arcade-1024.webp), [portrait before](../evidence/ef3-1/baseline-768.webp) and [portrait after](../evidence/ef3-1/arcade-768.webp). Read across each row, starting with Pier Puck and Billiards. The [audit](EF3.1A-ARCADE-AUDIT.md#cabinet-inventory) gives the order, original bounds, payouts and controls. Captures are local production builds in touch-enabled Chromium at the first full preview (before the rendering optimisation below). Animation positions can differ.

## Rendering check

The first full preview at `891ec416` passed all 22 targeted Chromium cases locally. Its hosted preview opened each of the eleven practice links, including the three reel speeds. The browser returned to the original canvas with no page errors or local storage entries. Golf advanced from hole one to two. The paid group test saved a ten-player turn, resumed for free on Player 2 and returned downstairs with Luma.

A short comparison with `42530504` in headless Chromium using SwiftShader found longer frames on the portrait rhythm track and maze. Their static lanes and walls now render into the existing background texture when the layout, options or level change. Sprites, note timing, effects and inputs remain live. This avoids another full-size texture.

The repeat check used 4.2 seconds of animation frames after starting each game. Main ran first at 1024 × 768 and the preview first at 768 × 1024. The revised 95th percentile interval was 33.4 ms for both games in both orientations. Main measured 33.4 ms except for the portrait maze at 50 ms. Pier Pulse still drew fewer frames in portrait (163 against 186) and landscape (170 against 209). Check the feel of the hit line on the physical tablet, especially with four pads on Fast. These short software-rendered samples cannot establish device frame rates.

## Review and handover

The shared Phaser scene separates a fresh round from a redraw. Rotation pauses live challenges and rebuilds the view from the current round. Resizing a result never pays it again. The shop view borrows the arcade canvas only while its modal is open, uses the existing interaction lock and confirmation buttons, then restores the previous game size. Its separate layout keeps the keypad, tray and daily shelf usable without changing the exploration camera or scene registry.

- TypeScript, formatting, lint, catalogue checks, architecture and verification policies, 1,175 unit tests across 205 files, production bundling, static smoke and the performance budget passed locally. The ten viewport cases check table geometry, all six pockets, power conversion and the 1,280 × 720 backing-pixel limit.
- The initial graph is 533.4 KiB compressed against 560 KiB. The largest lazy chunk is 31.8 KiB against 32 KiB. All 112 JavaScript chunks are in use. Preserve the limits and check grouping before adding more presentation code.
- Local touch checks include a rolling shot interrupted by rotation, keyboard aliases, receipt re-entry, the two keypads, a forced jam, gift delivery, all three reel levels and Starling’s redemption. The reel test compares its final resting position to its own starting row. A fixed pixel coordinate from the original canvas failed on the adaptive layout.
- The serial browser job timed out on the pilot. The [replacement draft run](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50663105861) passed at `0febbc89`. All eleven hosted practice links opened and returned to Games without a save or page error. The local browser run covered 22 cases, with three relevant cases repeated after the rendering optimisation.
- The release review covered the cumulative diff, documentation and test impact, including the shared loading path, shop interaction lock, resize handling and receipt settlement. The branch includes `42530504` from main. The separate World documentation change in #420 has no files in common with #421.
- [PR #421](https://github.com/tametheboardgame/unicorn-valley/pull/421) tracks the full browser suite, whole-game smoke, Merge Gate and deployment checks. A successful draft only qualifies the preview.
- A physical tablet check remains useful for Pier Pulse timing, the cue size, claw grip and portrait maze controls. Headless browser results cannot establish device performance. The next planned package is EF3.2, the wildlife quest.

## Release record · 21 December 2026

[PR #421](https://github.com/tametheboardgame/unicorn-valley/pull/421) passed [full qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50770561471) and merged at `5577aca076131bdfd7a11a35387a8b0abcfa0d50`. [Production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50775864001) passed for the [immutable build](https://9bd1ddb4.unicorn-valley.pages.dev/). The live site passed startup, save, reload, Continue, Pier Puck, Tidepool Billiards and Moonbeam Mini Golf.

[Main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50775864390) passed after retrying failed jobs on the same commit. The first attempt recorded a 185.4 ms frame baseline against 180 ms, plus timeouts for Maple, vending and Pier Puck. Locally the game could finish before the test tapped Pause. The separate test follow-up reads live controls with fewer browser calls and reuses keypad coordinates only until rotation. The time limits, touch events, checks and game rules are unchanged. Three pairs of repeat tests and all nine cases in the local regression run passed.
