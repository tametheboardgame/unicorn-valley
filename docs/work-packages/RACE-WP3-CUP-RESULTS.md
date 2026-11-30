---
id: RACE-WP3
title: Rainbow Cup return and race results
status: in_progress
autonomy: green
depends_on: []
parallel_safe: true
human_gate: race-results-preview-and-release
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: provisional
test_impact_scope: Rainbow Cup return, earned race rewards and Adventure save isolation in Just Games
---

# RACE-WP3 - Rainbow Cup return and race results

This draft uses the [racing inventory in #356](https://github.com/tametheboardgame/unicorn-valley/pull/356). It targets `main` independently of [hub wayfinding #358](https://github.com/tametheboardgame/unicorn-valley/pull/358).

- The Rainbow Cup board reopens after any of its five courses. The original return logic only noticed the three courses with the expansion presentation.
- The board counts finishes and uses explicit touch targets for Race, Race again and Close. The hit targets stay aligned when the hub camera scrolls.
- The shared result panel shows the specific ribbon or rosette and newly earned Cup pennant. Practice results show practice feedback. Duplicate world overlays that claimed a result was saved during practice have been removed.
- Session destinations govern race return. Crystal Cascade no longer queues an old Brook redirect after racing from another entry. Its presentation and shortcut remain in place.

## Evidence and release

- Local build, performance budget, architecture and project-state checks passed before the final Cup hit-target adjustment. 195 focused unit checks passed.
- Two local Chromium practice runs completed Crystal Cascade and Petal Parade through the normal Just Games catalogue from a save one finish short of the pennant. All Adventure storage keys remained byte-for-byte identical, and both results gave practice feedback.
- Three existing regional entry, course presentation and Mooncap shortcut checks passed. The new Cup journey covers Sunrise Sprint exit, Crystal Cascade as the fifth finish, board return, the normal Meadow exit and the persisted pennant. The workspace disconnected during the rerun after adjusting the board's camera-relative hit targets. Hosted CI must verify that journey.
- Preserve the five existing courses, Nova tutorial, save shape and progression rules. Physical tablet and preview acceptance remain open, followed by protected qualification and separate approval for merge and deployment.
