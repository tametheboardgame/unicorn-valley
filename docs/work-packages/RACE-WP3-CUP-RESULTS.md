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
- The board counts finishes. Screen-fixed hit targets keep Race, Race again and Close clickable while the hub camera scrolls. Keyboard players can choose an available event with the arrow keys, start with Enter and close with Escape. Escape closes just the board before a second press can leave the hub.
- The shared result panel shows the specific ribbon or rosette and newly earned Cup pennant. Practice results show practice feedback. Duplicate world overlays that claimed a result was saved during practice have been removed.
- Session destinations govern race return. Crystal Cascade no longer queues an old Brook redirect after racing from another entry. Its presentation and shortcut remain in place.

## Evidence and release

The 1 December local checks covered these existing routes.

- Rainbow Cup opened by the board, launched Sunrise Sprint by keyboard and reopened after leaving the course. The pointer launched Crystal Cascade as the fifth finish. The result named the pennant, the board reopened with the saved best time, and the pennant persisted after returning to Rainbow Meadow and reloading.
- Three Just Games finishes covered Crystal Cascade and Petal Parade with existing Adventure progress and Petal Parade with empty storage. Existing Adventure storage remained byte-for-byte identical. Empty storage stayed empty. The results identified plain practice and returned to Just Games.
- A fresh Woods visit discovered Whispering Woods, entered Mooncap Trail from its regional marker, saved a finish and ribbon, and returned to the Woods.
- 195 focused unit checks, TypeScript, lint, formatting, architecture, project-state checks, build, static smoke and the performance budget passed. The previous hosted run was cancelled and its Cloudflare preview failed. Check the follow-up draft head and preview separately.

Preserve the five existing courses, Nova's tutorial, save shape and progression rules. Physical tablet and preview acceptance remain open, followed by protected qualification and separate approval for merge and deployment.
