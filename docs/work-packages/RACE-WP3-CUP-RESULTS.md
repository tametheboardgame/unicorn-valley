---
id: RACE-WP3
title: Rainbow Cup return and race results
status: in_progress
autonomy: green
depends_on: []
parallel_safe: true
human_gate: race-results-preview-and-release
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: reviewed
test_impact_scope: Rainbow Cup return, earned race rewards and Adventure save isolation in Just Games
---

# RACE-WP3 - Rainbow Cup return and race results

The [combined racing release in PR #361](RACE-WP2.1-RACING-PRESENTATION-AND-CUPS.md) carries this implementation and its final review. The original draft remains a record of its independently tested scope.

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
- 195 focused unit checks, TypeScript, lint, formatting, architecture, project-state checks, build, static smoke and the performance budget passed. The [follow-up draft CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/46565725744) passed for `c54fff51`.

## Keyboard retry and return

On `c54fff51`, an Enter press released before the next frame was ignored by the results panel. The panel now handles fresh key-down events for Enter and R to retry, and M to return. It ignores key repeat and removes those handlers when the race shuts down. The existing pointer targets and Escape behaviour stay available.

The browser regression holds Enter from before the finish, then sends a fresh press and release between frames. It checks that Petal Parade restarts in practice, finishes the replay, returns to Just Games with a quick M tap and leaves Adventure storage empty.

The new regression and ten existing Chromium racing checks passed locally. The existing checks cover pointer controls on the result panel, the fifth Cup finish and saved pennant, Mooncap Trail's return, and three practice finishes with and without an Adventure save. The 113 focused unit checks, type checking, formatting, changed-file lint, architecture, project-state validation, build, startup budget and static smoke also passed.

## Adventure checkpoint isolation in Just Games

A checkpoint that arrived while Just Games was open could be copied into the primary Adventure save during practice. The browser trace found both the race's appearance read and recurring world background loads that could repair storage. Practice racing now uses the existing save decoder without writes. The three traced background systems suspend their Adventure work while the Just Games catalogue is active or paused beneath a game. Normal Adventure reads still repair storage as before.

The browser regression now opens Just Games before adding a checkpoint, plays and replays Petal Parade, then returns to the catalogue. The primary slot stays empty and the existing checkpoint stays byte-for-byte identical. Unit checks exercise read-only checkpoint, older-save and backup recovery followed by normal repair. All 905 unit checks passed, along with TypeScript, formatting, lint, architecture and project-state validation.

Preserve the five existing courses, Nova's tutorial, save shape and progression rules. Physical tablet and preview acceptance remain open, followed by protected qualification and separate approval for merge and deployment.
