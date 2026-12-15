# ENG-WP4 · Screen controls and input review

15 December 2026. Source baseline `452c7622`. This is a review of the current game and a bounded Phaser pilot under [#390](https://github.com/tametheboardgame/unicorn-valley/pull/390). Other previews are independent. Check each again after integration.

## Screen recipe

- Keep one live `.global-game-controls` group. AudioWorldManager and GlobalFullscreenControl own the state. Browser support and fullscreen events decide which buttons appear. Use the group's actual bounds in CSS pixels when positioning neighbouring actions. Account for the canvas scale, letterboxing, orientation and safe insets.
- Use UiDesignSystem and UiPrimitives. For a compact Phaser action that activates on press, draw the scene artwork first. Call `createLabelledUiAction` with the centre, size, text, callback and diagnostic name. Add the label and hit rectangle to the same layer as the surface. Attach hover feedback to the hit rectangle. The label is passive. Use full-sized actions for primary choices.
- Keep release, drag, hold and disabled behaviour explicit. The press helper cannot substitute for these contracts. Use the established confirmation panel for destructive choices. Keep native buttons keyboard accessible. Prevent canvas actions leaking through DOM controls. For a native top-layer dialog follow [the game dialog recipe](GAME-DIALOG-CONTROLS.md).
- Review the longest label, the smallest supported width, rotation, hit testing at the button centre, focus after Back, repeated opening and forced shutdown. Check adjacent controls with and without fullscreen. Explain any bespoke behaviour in the PR and name the journey that protects it.

## Control ownership and exceptions

| Surface | Renderer and input owner | Back, focus and clearance |
| --- | --- | --- |
| Title | TitleScene draws Phaser menu targets. TitlePortraitControlsManager supplies native touch actions. | Arrow selection and keyboard activation belong to Title. Keep the returning-player card and touch layout clear of the shell. |
| Exploration | The world owns actions. ExplorationHudOverlayScene mirrors fixed chrome independently of the camera. TouchMovementPad owns movement. | Keep currency and tickets clear of global actions. Release held input on blur. Modal exit restores exploration. |
| Village interiors | R6VillageInteriorScene and WalkableInteriorRuntime own Phaser interactions. | Escape closes an overlay. The exit returns to the calling scene. Keep disabled targets inert and preserve named label targets and enlarged hit areas. |
| Shops | ShopScene uses the exploration modal and input controller. ChampionshipVillageShopPanel registers Escape while open. | Back closes the shop, inventory has its own route. Keep balance, purchase feedback, tap guards and save failures with the owning service. |
| Story House | StoryReaderOverlay mounts a DOM dialog on the body with its own safe padding. | Catalogue close gets focus. Escape persists position and destroys the overlay. The reader covers global actions in the sampled layouts. Review header space and keyboard order with the Story House owner before migrating. |
| Grand Final | GrandFinalRaceScene draws timer, pause and results. RaceMobileControlsManager owns the touch deck. | Escape toggles pause during racing. Resume, restart and leave activate on release. Results offer retry and return. Preserve the independent [#394](https://github.com/tametheboardgame/unicorn-valley/pull/394) visual review. |
| Arcade | StarlightArcadeScene uses WalkableInteriorRuntime and the exploration HUD. Cabinets use the mini-game session. | Upper Back takes the stairs. Ground Back returns to the Beach. Check ticket balance, exit and saved receipt after play. |
| Just Games | JustGamesScene owns the Phaser selector and CompactGameCatalogue supplies native buttons. | Compact details focus navigation. Back returns to the list, then Title. Resume must ignore the key that just dismissed a game. A long title can run under fullscreen on narrow screens. |
| Crystalarium | CrystalariumFullMode owns the session. CrystalariumPortraitView uses semantic DOM controls and restores focus on redraw. | Preserve guide constraints, storage focus, drag cancellation and caller return. Keep sandbox and Adventure saves separate. |
| Mini golf | MoonbeamGolfScene opens a native modal with a shadow host and the live controls. | The handover panel takes focus. Course input resumes on dismissal. Keep paid exit confirmation and free exit distinct. [#398](https://github.com/tametheboardgame/unicorn-valley/pull/398) covers Escape, capture and teardown. |

## Phaser pilot and evidence

Rainbow Disc menu actions and Maple Baking rounded actions share centred 14 px bold labels, a full rectangular press surface and immediate activation. Keep their palette, hover treatment, layer depth and scene-specific actions. Chess Plaza uses local graphics coordinates and custom hit geometry. Village overlays have scroll locking, disabled choices and named labels. Those contracts need separate review before reuse.

Local pinned Chromium at 1280×720. Open Just Games, select Rainbow Disc Match and inspect Standard. Return and open Wobbly Cake at the recipe stage. Compare the central 216×44 pixels of Standard and Back to Games before and after the change, both idle and hovered. All four crops matched pixel for pixel. Real presses opened play and returned to the catalogue. This narrow comparison does not cover entire screens or physical touch. The first playable build changed from 558.6 to 558.7 KiB gzip across ten initial chunks. Both builds emitted 108 JavaScript chunks. There is no startup saving to claim.

For the separate shell check, open Title, Story House, Escape, Just Games and the golf detail where the compact catalogue is active. Sample the centre of each global button with document.elementFromPoint. Use 1280×720 with mouse and 390×844, 844×390, 768×1024, 1024×768 and 320×700 with emulated touch. Each route kept one group. Both buttons were reachable at Title and in the catalogue. Neither was reachable inside the reader, whose overlay sits above the shell. The golf title overlapped the group at 390 and 320 wide. The list heading also overlapped at 320. This is baseline evidence, separate from any later clearance fix.

Rollback restores the two scene implementations, UiPrimitives, UiDesignSystem and the helper tests together. Retain the existing browser journeys. Physical tablet, text zoom and final visual acceptance remain open.
