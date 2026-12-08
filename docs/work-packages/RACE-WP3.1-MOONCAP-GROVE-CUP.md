---
id: RACE-WP3.1
title: Whispering Woods Cup and Crystal roster
status: complete
autonomy: amber
depends_on: [RACE-WP2.1]
parallel_safe: false
human_gate: woods-cup-tablet-preview
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: reviewed
test_impact_scope: Woods Cup launch, score compatibility, Crystal race replacement, gate return, global mute, lazy Continue and Just Games isolation
---

# Whispering Woods Cup and Crystal roster

The approved completion roadmap starts regional racing at Mooncap Grove. Use the shared exploration and race controls, existing Cup board and course IDs. Preserve the native touch targets, adventure appearance, personal bests, original pennant and trophies already awarded. Maintain the Meadow qualification for Crystal.

## Released implementation

- Follow the wider branch north from the main Whispering Woods path, past the Mooncap Grove mushrooms to the race hub door in the clearing. The hub holds the Cup board and all four arches. Races return to their own arch. The exit returns to the doorstep, and Continue restores the hub when it was the last Adventure location.
- Mooncap Trail keeps its race ID, time and original Cup score keys. Mossy Hollow Dash is a brighter run over woodland roots. Glowfern Sprint is a faster route through the glowferns. Firefly Lantern Trail uses the shared forward-riding controls on a five-obstacle course with six sparkles. The Woods Cup uses the existing standings, score persistence and podium celebration.
- The Woods trophy has green enamel, leaf handles and a crescent medallion in the hub and on the podium. Its solid plinth has a clear approach to the records board. The doorway sign sits above the frame, and the camera keeps it clear of the HUD along the approach. The tutorial and all regular side-on races use the same 168 × 136 racer frame for the player and rivals.
- Brook Bridge Run fills Mooncap's previous Crystal slot. The two bridges, seven sparkles and its own ribbons use the side-on engine. The existing Meadow qualifications, Crystal trophies and original Valley Racing Pennant remain valid.
- All events use the canonical Adventure and Just Games variants. The world adapter passes the course ID to the race session and RaceScene selects it on arrival. This keeps the authored side-on layouts out of the title and first-playable download.

## Review, evidence and release gate

- In the initial roster preview, the 926-unit suite, type checks and production build passed. The first-playable graph is 558.2 KiB gzip against the 560 KiB budget. Nine targeted Chromium checks cover course themes, all four Woods events, the Crystal gate and its replacement race, and touch steering and Duck. The landscape tablet scenario uses touch inputs to collect all six Firefly Lantern sparkles, wins the Cup, returns to the correct arch and verifies the saved podium after reload.
- For the dedicated race hub, 928 unit tests, TypeScript, the production build and static smoke passed. The first-playable graph is 558.8 KiB gzip against the 560 KiB budget, and the build meets the 112-chunk limit. Six selected Chromium checks cover the single Woods entrance, the hub exit, all four Woods race returns and the Crystal replacement race. The tablet test collected all six Firefly Lantern sparkles, won the Cup and reopened the saved podium through Continue.
- David accepted the relocated Woods doorway and approach on 7 December 2026. He reported global mute toggling during location changes. The shared mute button now releases pointer focus and isolates keyboard activation; the Woods approach test exercises Enter with mute enabled, verifies mute on entry, exit and Beach arrival, then explicitly unmutes. A unit contract covers muted world, hub and race music contexts. Cloudflare deployed the mute correction at d962245; static, unit and build checks passed in CI 47813467669.
- On 7 December 2026 David explicitly accepted the Woods preview and authorised merge and production release. Physical tablet difficulty remains covered by the integrated replay; the automated tablet course and podium scenario passed on the earlier candidate.
- Final source review covers stable race IDs, transferred Mooncap points, existing trophies, independent Just Games sessions, shared racer visuals, collision and gate returns, lazy-scene Continue, and global mute input. All eight changed unit/browser test contracts are reconciled in PR #367. No test, performance limit or merge gate has been relaxed.
- Authoritative exact-head [CI #47828305837](https://github.com/tametheboardgame/unicorn-valley/actions/runs/47828305837) passed on `22258f298bdc6ce500f1b3b50f10ab50cba191c1` after a bounded retry of whole-game smoke and Merge Gate. GitHub confirms [PR #367](https://github.com/tametheboardgame/unicorn-valley/pull/367) merged at `5bab23812717c255064eb120264c30e9f29c483b`. Cloudflare Pages confirms successful deployment of that exact merge commit ([deployment](https://1ab89d34.unicorn-valley.pages.dev/)). Independent live browser replay was unavailable; the integrated physical tablet replay remains outstanding. [Post-merge CI #47837509601](https://github.com/tametheboardgame/unicorn-valley/actions/runs/47837509601) subsequently passed all required jobs. The next World package is the Beach area and transport frontage (#368), then the Beach Cup under UV-D032.
- CI 47817143402 on 9bee105 passed static, unit, build, whole-game smoke (including the Nova/Sunrise journey in 1.2 minutes), cross-browser and the Woods tablet trophy test. Chromium shard 6 completed 76 tests and failed the same Nova/Sunrise journey at the final title Continue click after both races and reload, exhausting its existing 90-second budget. Earlier head 645a387 had timed out during the final Continue restore as well.
- The bounded test-harness correction in this PR uses the existing lightweight sceneState diagnostic for race start and finish, polled every 150 ms, before checking the visible result marker. The previous helper repeatedly traversed all scene objects and their bounds on each animation frame during both full races. Retain the original 90-second budget, actual keyboard-controlled races, lock, unlock, quest, course identity, gate return, reload and saved-result assertions. The reduced test observer workload is a hypothesis to verify through fresh exact-head CI, not a proved runtime speed-up. No production code or shared CI policy changes.
- The independent quest and Beach work can be validated against this draft without changing its boundaries. The Beach layout reserves the raceway beside Skipper.

