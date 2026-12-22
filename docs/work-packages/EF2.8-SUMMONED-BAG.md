---
id: EF2.8
title: Summoned Bag
status: complete
autonomy: amber
depends_on: [EF2.7]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Inventory entry and return, saved animation preference, Map isolation
---

# EF2.8 · Summoned Bag

[EF2.7](EF2.7-RACE-EARNINGS.md) merged at 514a695e in #417. [Deployment smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50524666441) passed.

David and Eleanor selected D. No wearable or decorative Bag. Keep unicorn accessories unchanged.

## Playtest

- In the meadow, tap Bag or press I facing either direction. Watch the star clasp appear and the unicorn dip its head before inventory opens (820 ms). Close with the cross or keyboard. The head lifts and the bag disappears before control returns (480 ms).
- Turn off Bag animation under Settings > Accessibility, reload and check both directions are instant. Reduced motion also skips the sequence. Map stays instant.
- Try long manes, hats, camera edges, interiors, rapid taps and changing accessories. Check movement and wallet after closing. If painted art is unavailable, access stays instant.

David approved the preview on 20 December 2026. Review covered the modal lifecycle, player visibility, Map isolation and preferences. All 76 focused tests passed including 7 Bag tests. EF3.3 decoration is retired.

[EF2 release record](EF2-ACCEPTANCE.md#release-evidence) · Merged and deployed. Physical tablet replay remains separate.
