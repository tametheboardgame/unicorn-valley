---
id: EF2.4
title: Shell Cove
status: complete
autonomy: amber
depends_on: [EF2.3]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Shell Cove art, beach discovery, saved Bag item tile and detail view
---

# EF2.4 · Shell Cove

[EF2.3](EF2.3-MOONFLOWER-GLADE.md) merged in #413 at 43c7ebae. [Full qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50487080031) and [production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50490592000) passed.

Use Eleanor’s [approved star spiral](https://github.com/tametheboardgame/unicorn-valley/blob/8eadef627766b52fb65470a9a3f66b2c73a35a84/docs/art/eleanor/sprites/shell.png) at the cove and in the Bag. Keep the other two named shells distinct. No change to the three discovery IDs, collection radii, quest triggers, flags, currency or inventory counts.

## Visual review

- Open `/?diagnostics=1&scene=beach&visit=shell-cove` on a preview host. The temporary save resets on reload.
- Walk east towards the large sparkling spiral. Only its discovery marker should disappear. Revisit the spot and check the Bag still contains one Sunrise Spiral.
- Compare the star, pearl and coil in the Bag tile and selected detail, on desktop and tablet. Check contrast against sand and distinguish smaller static shells from the pickup.
- Check Moon-speckle, Wave-fan and Coral’s collection still work, then reload an ordinary save to check the icon away from the beach.

The beach map, quest and economy suites passed locally (18 tests). David approved #414 at 45f46cac on 19 December 2026. Browser review confirmed the sparkling pickup disappeared and one Sunrise Spiral appeared with matching artwork in both Keepsakes views. Draft CI passed in run 50491061063. Existing beach and Bag contracts remain applicable because the interaction, inventory and reward logic is unchanged.

[EF2 release record](EF2-ACCEPTANCE.md#release-evidence) · Merged and deployed. Physical tablet replay remains separate.
