---
id: EF1.8
title: Exploration camera follow and visible player
status: in_progress
autonomy: amber
depends_on: [EF1-PLAYTEST-FIXES]
parallel_safe: false
human_gate: playtest
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Shared exploration follow, bounded gallop lead and viewport regression coverage
---

# EF1.8 · Exploration camera follow

Reported by David on 15 December 2026: during exploration it is possible for the unicorn to run off the side of the screen. The player should normally stay centred, with only a slight amount of give during galloping.

## Scope and expected behaviour

- Reproduce using normal input; distinguish world coordinates, camera scroll, viewport bounds, zoom, follow smoothing, game frame timing, scene transitions and viewport/HUD overlays. Record the actual affected scenes and input. The defect is owner-reported; this planning commit does not claim reproduction or a fix.
- Investigate the shared exploration camera owner before modifying individual scenes. Walking should keep the player close to the centre of the playable camera viewport whenever world bounds permit. Allow only a small, bounded gallop look-ahead or follow offset; smoothly return to centre when stopping, changing speed or direction. Choose exact tolerance from measured gameplay and owner preview; avoid large dead zones, drift, snap/jitter or motion sickness.
- The complete controllable unicorn should remain within the visible gameplay area during normal exploration, including long held input, gallop, click-to-walk, rapid reversals and diagonal movement. At legitimate world edges or small bounded interiors, the camera may clamp rather than exposing unrendered space; the player must still be visible. Do not change movement speed, physics, colliders, world geometry, race cameras or deliberate cutscene framing merely to hide the issue.
- Cover desktop, tablet portrait/landscape, phone layouts, keyboard, touch and click navigation, camera/HUD independence, resize/rotate/fullscreen, scene arrival, fresh load, Continue, and lower frame-rate conditions. Walk and gallop across representative large regions and bounded interiors, including the reported route once reproduced. Preserve existing first-second movement and return tests; add explicit viewport-relative player visibility/centre contracts using diagnostics where appropriate.
- Use a separate bounded World PR and coordinate shared files with draft #409. Refresh dependent branches after merging. This repair is the next priority before further broad World changes; no new content scope. Owner visual/playtest acceptance, complete impact review, exact-head CI and deployment verification required. Physical tablet replay remains part of EF1/section acceptance.

## Planning review boundary

This integration commit records the approved reported defect and planned coverage only. Implementation PR must independently assess the actual source/test diff and finalise the test-impact review, including any shared camera owner and affected scene contracts. No release acceptance is implied.

## Implementation and owner acceptance

World PR [#410](https://github.com/tametheboardgame/unicorn-valley/pull/410). The previous preview `52a1486` was accepted by David on 15 December: “ok this is looking good! I can't outrun the camera which is great”. Formatting-only `54560e4` retains the same gameplay. Static checks and production build passed on that head; targeted browser validation was running when acceptance was recorded. This is owner acceptance of the camera behaviour, not full device coverage or production release authority. Source inspection found several large dead zones, slow follow and approach offsets; no independent reproduction of the original defect is claimed. Implementation uses immediate bounded Phaser follow and a 48 logical-pixel maximum smoothed gallop lead, leaves movement/physics and fixed-room/race framing unchanged, and lowers the Woods Cup sign six pixels. Added pure policy tests and viewport-relative assertions to existing click-navigation routes.

## Final review, 16 December 2026

The implementation follows the plan merged in #408. David authorised merge and deployment subject to successful checks. Reviewed scene bounds, zoom, shutdown cleanup, gait input, fixed rooms, race framing and the existing Woods sign contract. No changes to saves or movement rules.

The [failed trace](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49608434150/job/152785987184) showed the second Rainbow Run click opening Luma's dialogue. Moving both 350-unit routes from y=1110 to y=990 clears the Talk control. All gait, arrival, visibility and follow assertions remain. [Targeted CI on ba3733e](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49784413017) passed all 31 browser checks, static checks and build.

Require full CI and immutable preview smoke on the reviewed commit before merging. Verify the resulting main commit and production smoke before resuming #409. Physical tablet replay and sustained low-frame-rate play remain outstanding. The 30/60 Hz unit comparison covers the camera policy only.
