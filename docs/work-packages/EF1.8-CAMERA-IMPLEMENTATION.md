---
id: EF1.8-CAMERA-IMPLEMENTATION
title: Exploration camera implementation
status: in_progress
autonomy: amber
depends_on: [EF1-PLAYTEST-FIXES]
parallel_safe: false
human_gate: playtest
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Shared follow policy across exploration regions and walkable interior runtime
---

# EF1.8 implementation draft

Owner reports the controllable unicorn can leave the screen. Source inspection found repeated 260 by 150 dead zones and 0.11 per-frame follow interpolation; Rainbow Run plaza added 275 world units of vertical offset and Woods door framing added up to 220. These are plausible contributing causes, not a confirmed reproduction. Replace the slow positional follow with immediate bounded Phaser tracking, smooth only a 48-logical-pixel maximum gallop lead in screen space (100 ms time constant), reset on scene start, remove listeners on shutdown. Retain fixed room framing, existing zoom, map bounds and all movement/collision rules. Woods Cup sign lowered six world pixels to preserve readability with a centred camera; original sign clearance contract remains unchanged.

Existing real click-navigation browser routes now observe viewport visibility and centred follow relative to clamped map bounds. Add pure offset tests for diagonal movement, zoom, release and 30/60 Hz equivalence. No local browser run or physical reproduction claimed. Draft preview and hosted checks, then owner playtest, final review and exact-head CI. Reconcile the canonical EF1.8 planning file in #408 after it merges. Keep the EF2 draft separate; no merge or production deployment authorised yet.

Owner accepted the deployed gameplay preview on 15 December; canonical implementation evidence now lives in [EF1.8](EF1.8-EXPLORATION-CAMERA.md). Draft checks are not release qualification.
