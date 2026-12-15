# Shared controls for native game dialogs

ENG-WP4 C/D pilot, 14 December 2026. Scope is the native dialog used by Moonbeam Mini Golf. Phaser menus still need a separate layout review.

## Adding a screen

1. Keep the existing control group from index.html. AudioWorldManager and GlobalFullscreenControl own settings, browser support, keyboard isolation and pressed state. Never clone the buttons or write a second settings store.
2. Attach the native dialog, then call `showGameDialog(dialog, onExit, host)` in `src/game/ui/GameDialog.ts`. Omit the host for ordinary DOM content. A shadow host inside the dialog needs a default slot. The helper opens before moving the real controls. On a browser exception it removes the failed dialog and schedules the return after the launch completes. Stop setup if the result is null.
3. Register frame cancellation and input cleanup with the returned `scope.own`. Bind `() => scope.close()` to scene shutdown. Use `dialog.close()` for normal exits, including Escape after any confirmation. The native close event restores the live group before calling the return action. Forced shutdown cleans up immediately and suppresses that queued navigation. Keep one game modal open at a time. Use an inner panel for confirmations.
4. Reserve the live group's measured rectangle including safe areas. Leave hidden fullscreen controls hidden on unsupported browsers. Ignore keyboard game shortcuts when the event originated from a control. Test mouse, touch, keyboard and viewport rotation.
5. Pause animation callbacks while a blocking menu is visible. Resume once with a fresh clock. Verify a second handover cannot start another loop and that forced exit cancels pending work.

## Modal lifecycle regression

On the original golf pilot, forcing a scene change during practice left the dialog connected and the live controls outside the shell. The old game still consumed Arrow Left during that task. Native close runs asynchronously. The launch and return contract now checks all three conditions inside the same task as shutdown. It also exercises a refused modal open, another launch, initial panel focus, fullscreen refusal, Escape and re-entry. The ordinary Exit and paid ten-player journeys remain separate. After a keyboard launch, check that focus returns to the original element when it is still present and the destination has not already taken focus.

## Input and animation checks, 15 December 2026

Only the active pointer may cancel a drag. A normal release commits the putt before the browser reports lost capture. If capture ends early, abandon the aim and allow the next input. In the regression, transferring capture away during a drag and releasing outside used to leave Space stuck at zero strokes. The test now checks zero after cancellation and exactly one after Space.

The free practice journey checks the live buttons and their bounds against Exit, heading, tutorial and Putt after rotation at 768×1024, 1024×768, 390×844, 844×390 and 1280×720. The same check covers lobby actions. These are Chromium viewport changes. Physical device, zoom and browser chrome review remain separate.

In a local 1280×720 Chromium probe on d160d169, count calls to the course canvas context's clearRect over 13 animation callbacks per sample. Start free two-player golf, putt on the first hole for each player, pause at each handover, then leave and reopen solo. Active samples gave 13, 13 and 13 paints, against zero at both handovers. Each sample spanned about 200 ms between first and last callback. This checks for idle painting and duplicate draw loops over short samples. It does not measure heap retention or native tablet performance.

## Pilot evidence and follow-up

The Just Games launch test checks position, one live group, mute toggle, keyboard activation without a stroke, fullscreen reachability subject to support, original node restoration and Adventure save isolation. The paid Arcade journey covers ten-player purchase, save and resume. A local Chromium probe exercised 390×844, 844×390, 768×1024 and 1024×768, switching between lobby, play and return.

The production build groups already loaded quest, companion and resident code. Initial JavaScript went from 14 to 10 chunks and 559.9 to 558.6 KiB gzip. Total JS chunks fell from 112 to 108. Budget limits did not change. No claim about device load time follows from transfer size alone. Check first entry latency on physical tablets before broadening the change.

Next compare Grand Final timer and pause placement with the measured control rectangle. Review Rainbow Disc and Cottage menus against UiPrimitives and UiDesignSystem before choosing a Phaser pilot. Keep distinct artwork and input contracts. Capture portrait, landscape, keyboard and long-label evidence for visual review. Avoid migrating all scenes at once.

## PR #392 regression checks, 14 December 2026

Local headless Chromium passed the Just Games practice and paid ten-player Arcade journeys. A separate rotation probe checked that mute remained reachable at 390×844, 844×390, 768×1024, 1024×768 and 1280×720. The captured course layouts kept the controls clear of Exit, Tutorial and Putt. Physical tablet acceptance remains open.

Run 49317594264 also exposed two browser timeouts. The Crystal Cup unlock and return checks now run separately from the full Grotto Glow failed-write race. Rainbow Disc waits for the recorded visible route before checking that the cue has gone and input is unlocked. Both scenarios passed locally. No game timing, global timeout or retry policy changed.

## Grand Final control placement

The race renders a canvas Pause button for desktop and uses the mobile control deck on touch devices. The mobile manager only loads on touch-capable browsers. Keep the desktop position in the scene and use the same measured clearance for both renderers.

At 1024×600 the original Pause rectangle started at y=36 while fullscreen extended down to y=60. At 1280×720 the desktop Pause target started at y=21. The timer's Graphics container also reported zero native bounds, making a comparison with its right edge unreliable. The named timer now reports the dimensions of the plate itself.

- Use the bottom of the live control group relative to the canvas, plus eight CSS pixels. Account for letterboxing. Convert this distance to logical canvas units for the desktop plate, label and input rectangle.
- For portrait touch controls reserve the group height above the canvas. Clear the reservation on exit or rotation. Preserve the separate portrait controls below the game.
- To review, enter the Grand Final with a qualifying save. Check Pause, fullscreen and mute separately. Restart, pause again, then leave. Rotate through 1024×600, 844×390, 768×1024, 390×844 and 1280×720 and back. Check that the clock remains readable and the menu actions remain reachable.

The Grand Final browser journey moves from Beach to the progression spec in #391. Keep the geometry checks with that journey when the test move lands. The unit test covers CSS clearance, including the case where letterboxing already provides enough room.
