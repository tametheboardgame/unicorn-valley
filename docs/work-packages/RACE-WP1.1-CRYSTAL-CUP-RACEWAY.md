---
id: RACE-WP1.1
title: Crystal Cup Raceway hub polish
status: complete
autonomy: amber
depends_on: [RACE-WP2.1]
parallel_safe: false
human_gate: crystal-raceway-hub-preview
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: reviewed
test_impact_scope: Crystal Cup Raceway arrival, clubhouse, course wayfinding and presentation, scoring, saves, touch input and return routes
---

# Crystal Cup Raceway hub polish

The racing baseline merged in [PR #361](https://github.com/tametheboardgame/unicorn-valley/pull/361) at `df94ad4075cb1802a6324d6bf636bc6f7ab395ed` after the exact-head [qualification run](https://github.com/tametheboardgame/unicorn-valley/actions/runs/47127821781), including all six Chromium shards and the Merge Gate. The [production build](https://unicorn-valley.pages.dev) served the qualified game's assets and passed the deployed startup, save, reload and Continue smoke test. The independent integration checkpoint #354 owns the root and World status reconciliation.

Give the existing Crystal Cup Raceway a distinct Crystal Brook plaza with four clearly signed gate approaches, a walk-in clubhouse and its Cup board and trophy. Use the accepted Rainbow Run clubhouse as the functional reference for entry, exit, leaderboard access and trophy placement. Keep visual review on its own draft PR.

- Keep the Brook arrival and exit route legible. Use the existing Raceway scene and save location for the outdoor hub, with the clubhouse as an interior state. Continue restores the hub and course exits return to the outdoor event gate.
- Use the shared exploration header and portrait controls in the Raceway and its clubhouse.
- Score Crystal Cascade, Mooncap Trail, Grotto Glow Sprint and Crystal Lantern Trail. The Grotto adds a side-on race with crystal hurdles, glowstream boosts and its own ribbons. Shoreline Surge stays at Starlight Beach and in Just Games, with its existing race records. Use the shared gate, Cup board, trophy and return code.
- Show the saved coat and mane colours in both riding trails. Keep longer race return labels inside their results buttons.
- Crystal Cascade uses the shared start and finish arches and the race HUD title. Its water scenery and Prism Current shortcut use the course presentation layer.
- A failed regular race save keeps the finish time and return controls available and explains that the result could not be saved. Award Cup trophies and show the ceremony after a successful write.
- Keep the clubhouse frontage and gates visually distinct through the Crystal Brook palette and crystal shapes. Keep the door and windows clear under the roof. Place the board and trophy so the player remains visible as they approach.
- Reuse the existing race rivals and interaction patterns. Clover stays in the plaza and Breeze stays in the clubhouse. Their conversations use their canonical resident portraits. Keep the short dialogue friendly and make the Cup board easy to find from the entrance.

## Verification

- Follow Continue from Crystal Brook, enter the Raceway, enter the clubhouse, open the Cup board, launch a regular race and a rider trail, and confirm both return to their outdoor gates.
- Check a fresh save and a qualified save for correct clues, Cup availability and continued saved progress. Check the Brook round trip, clubhouse exit and Continue from an interior visit.
- Check touch and keyboard on desktop, landscape tablet and phone. Check that the three established Crystal Raceway browser specs still cover its scene, gate unlocks and save paths.

## Release review

- On 5 December 2026 David accepted the visual direction subject to removing Crystal Cascade’s duplicate signage and title, and requested the final release review. Full qualification and production approval are separate steps.
- Review normal qualification and archived Shoreline records, Adventure and practice save boundaries, the course results and trophy award, and returns from the race, trail and clubhouse. The unlocked playtest is maintained on a separate branch.
- David authorised merge and production deployment on 5 December 2026. [PR #362](https://github.com/tametheboardgame/unicorn-valley/pull/362) merged at `bb9369c8fc6591b07d5b49895af70c55cc191be3` after [CI #47507330767](https://github.com/tametheboardgame/unicorn-valley/actions/runs/47507330767) passed on exact head `fedd4dacbe9571948b5602327f9ef334dd27b793`.
- The [live site](https://unicorn-valley.pages.dev/) served the assets from the [verified deployment](https://a12269d4.unicorn-valley.pages.dev). Fresh Adventure startup, save, reload and Continue passed. The Raceway showed the normal unlock clues and Crystal Cascade displayed a single title and pair of arches.
- An isolated qualified save entered Grotto Glow Sprint from the clubhouse board, finished, saved a time and Cup points, returned to the Grotto gate and retained the result after reload and Continue.
- Integration checkpoint #354 records the World hand-off. The remaining regional Cups and Valley Grand Final are future work.

## Later integrated correction

#367 replaced Mooncap Trail with Brook Bridge Run in the Crystal Cup. Mooncap belongs to the Woods Cup. #369 restored click movement in the Crystal plaza and clubhouse; both passed. The earlier roster is historical.
