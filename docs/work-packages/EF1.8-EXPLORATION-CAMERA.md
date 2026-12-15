---
id: EF1.8
title: Exploration camera follow and visible player
status: approved
autonomy: amber
depends_on: [EF1-PLAYTEST-FIXES]
parallel_safe: false
human_gate: playtest
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Documentation-only owner-reported camera defect and planned exploration regression coverage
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
