---
id: RACE-WP2
title: Touch controls after race replay and rotation
status: in_progress
autonomy: green
depends_on: []
parallel_safe: true
human_gate: race-controls-tablet-and-release
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: reviewed
test_impact_scope: Touch lifecycle across race replay and rotation, plus the shared rider trail touch layout
---

# RACE-WP2 - Touch controls after race replay and rotation

The [combined racing release in PR #361](RACE-WP2.1-RACING-PRESENTATION-AND-CUPS.md) carries this implementation and its final review. The original draft remains a record of its independently tested scope.

The [racing inventory in #356](https://github.com/tametheboardgame/unicorn-valley/pull/356) covers the existing five courses and Nova's tutorial. This draft starts from main and owns the shared race touch deck and its mobile browser checks. Its files are disjoint from [hub wayfinding #358](https://github.com/tametheboardgame/unicorn-valley/pull/358) and [Cup outcomes #359](https://github.com/tametheboardgame/unicorn-valley/pull/359).

## Scope

- Give the next run fresh RUN and JUMP controls when a player chooses Race again with a finger held on the previous run.
- Keep Resume available when a player pauses in landscape and rotates into portrait. Resume continues the same race with a released RUN control.
- Retain the existing touch layout, keyboard support, race physics, courses, progression, mini-game session and save contracts.

## Acceptance

Playwright exercises the full replay, the opened countdown, fresh RUN and JUMP input, and landscape pause through portrait Resume. The existing portrait, landscape, tutorial and hybrid checks continue to exercise the established layouts and simultaneous inputs. Physical tablet, final protected checks, merge and production deployment retain their existing gates.

## Checkpoint on 1 December 2026

- Reproduced both regressions on main at `d835e86f`: RUN stayed active after the replay countdown appeared, and Resume was hidden after rotating a paused race to portrait.
- Both regressions pass with the fix. The two racing browser specs passed all seven Chromium tests, including Nova's first run, the finish panel and hybrid touch input.
- All 95 targeted unit tests passed. Type checking, formatting, the architecture and project-state validators, the production build, the startup performance budget and static smoke passed. The changed-file lint check reported seven existing CSS warnings and no errors.
- Next gate is hands-on tablet acceptance of the replay and rotation paths, followed by final test-impact review and protected qualification.

## Browser layout verification

The [targeted browser run for #359](https://github.com/tametheboardgame/unicorn-valley/actions/runs/46592104538/job/142452513609) recorded the full-height play area before the touch deck activated and the deck position afterwards. Its failure screenshot shows the deck below Nova's tutorial track once the layout is active.

The browser check now waits for the active touch layout and reads both bounds in a single browser task. It still checks that both surfaces have visible height, that the play area clips overflow and that the deck starts below it. The six Chromium touch checks passed, covering Nova, both orientations, retry, pause and hybrid touch. Formatting, changed-file lint, TypeScript and project-state validation also passed.

## Meadow Ribbon Trail tablet playtest, 4 December 2026

A tablet playtest found that riding was difficult with thumbs resting at the bottom corners. On the live build at 1024 × 768, the left arrow began 209 CSS pixels from the edge and all four riding buttons were 48 pixels high. At 820 × 1180 the row sat halfway down the display.

- Put Left and Right at the bottom left and Duck and Jump at the bottom right, with Jump nearest the corner. Move Back to the top left. The four riding targets are at least 60 CSS pixels tall and the course view sits above them.
- Steer and jump as soon as the thumb touches. Duck stays held until that touch ends or is cancelled, including while the other thumb steers. The same controls apply to both rider trails and to Adventure and Just Games.
- All 15 trail browser checks passed on the approved preview source. Coverage includes both tablet orientations, portrait and short landscape phones, simultaneous steering and Duck, cancellation and return. A touch-only run on the hosted preview collected all four Meadow sparkles and returned to the title.

### Shared controls for future trails

All forward-riding trail races run through `RiderTrialScene` and use `RiderTrailTouchControls` on touch devices, from both Adventure and Just Games. Add new routes as course data to the shared rider scene and use its control layout. Check both tablet orientations and simultaneous steering and Duck as part of accepting each new trail.

David approved the control preview and authorised merge and production deployment after qualification on 4 December 2026. The physical tablet playtest follows deployment. PR #364 carries the release evidence for this follow-up. The World integration checkpoint #354 owns the stream and global state reconciliation.
