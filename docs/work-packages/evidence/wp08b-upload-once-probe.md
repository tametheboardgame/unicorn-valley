# WP08 painted texture upload-once experiment

29 December 2026. Exact WP08B draft base `f31402e4d48e6cec66f34952c4c2306a7a76b205`. This is a deliberately isolated candidate for the World owner, not release authority or a claim of hardware FPS improvement.

Phaser 4's `TextureManager.createCanvas` immediately registers and uploads an empty canvas. The original `InteriorPainting` then paints, calls `CanvasTexture.refresh` and uploads the same surface again. The prototype uses Phaser's existing CanvasPool, paints first and registers with `addCanvas` once. Later clock transitions still refresh on the existing subscription. Scene-owned disposal is unchanged, no new persistent cache, no change to any artwork, RNG, geometry, depth, interaction, save, or travel contract. A failed pre-registration draw returns the canvas to the pool. New unit tests cover order, initial no-refresh, real later clock refresh, shutdown/unsubscribe, and a failed paint.

Both built with Vite from the exact World archive, candidate differs only in this painter (unit tests independent). Same cloud Chromium runner, 800×1280 touch emulation, isolated saves, active HUD, direct diagnostic scene entries, 750ms settling then 3.5s sample and screenshot. A single ordered sequence per build; not a controlled real-device FPS benchmark. Entry timings and frame durations vary substantially on this software-rendered runner, so we make no claim of speed in milliseconds or sustained FPS. Upload pixel counts include aggregate WebGL data submissions, not resident memory or network bytes.

| Scene | Original uploaded Mpix | Candidate uploaded Mpix | Reduction |
| --- | ---: | ---: | ---: |
| Whispering Woods, first | 8.648 | 5.874 | 32.1% |
| Firefly Grove | 4.204 | 2.414 | 42.6% |
| Windmill Lookout | 4.485 | 2.555 | 43.0% |
| Rosehip | 5.179 | 2.942 | 43.2% |
| Bluebell | 5.405 | 3.015 | 44.2% |
| Sunpetal | 5.153 | 2.890 | 43.9% |
| Whispering Woods, revisit | 5.716 | 2.938 | 48.6% |

All seven comparisons visually inspected. Whole-screen pixel equality 99.02–99.996%, small differences attributable to sampled positions/frames of the moving unicorn, Pipkin and fireflies; static image identities, coordinates, dimensions, depth, visibility and scene object count unchanged (verified from diagnostics excluding dynamic Pipkin and eight moving Grove lights). No runtime page errors. See [side by side](wp08b-upload-once-comparison.jpg) and [counters](wp08b-upload-once-probe.json).

TypeScript and targeted unit contracts passed: 4 files, 12 tests. Both builds passed. This is a material reduction in repeated GPU submissions without degrading art. Full native-touch, interactive, clock and scene lifecycle browser qualification, integrated exact-head CI and good-device traces remain open. Do not weaken existing release gates. This is a first step; do not add a global unlimited cache. The complementary save-read investigation is in [#458](https://github.com/tametheboardgame/unicorn-valley/pull/458).
