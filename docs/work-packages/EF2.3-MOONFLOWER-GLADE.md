---
id: EF2.3
title: Moonflower Glade
status: in_progress
autonomy: amber
depends_on: [EF2.2E]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Moonflower field rendering, the shared bloom clock, Willow pickups and preview isolation
---

# EF2.3 · Moonflower Glade

World draft based on #412, merged at 65e8ecf. [Deployment smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50480712687) passed startup, save, reload and Continue.

Eleanor and David approved the flower concepts. The nine transparent PNGs come from [the source pack at a92c5be](https://github.com/tametheboardgame/unicorn-valley/tree/a92c5be8691d631021b9873101f37511de6dd5d7/docs/art/eleanor). Leave the other assets on #411 for later packages.

## Preview and acceptance

Append `/?diagnostics=1&scene=glade&visit=moonflowers` to the Cloudflare branch preview. This starts Starlight at the field with a temporary save. Reloading the preview resets it.

- Check the full disc, half moon and gold crescent at normal desktop and tablet zoom against foliage. Look for three varieties, stable roots, varied silhouettes and good separation around the three glowing crescent seeds.
- Watch 90 seconds. Each phase holds for 24 seconds and blends for six. The west leads the east by about 32 seconds. Check that pausing stops the sweep, leaving and returning preserves elapsed play, and reduced motion holds the picture still.
- Collect each seed and confirm the parent plant stays rooted using touch or keyboard. Check the counter and Willow’s quest. Use an ordinary save for reload persistence. Check movement, sorting behind the blooms and access from the west.
- Keep the existing item, interaction IDs, coordinates, radius and quest flags. No new save fields. The shared clock lasts one game session.
- Visit `/?diagnostics=1&scene=village&visit=willow-garden` for the planted village beds. Add `&prepared=1` for a temporary save with three seeds to give Willow. Check that planting appears immediately, then inspect the cottage garden in the Glade.
- Inspect the southern field edge for stray flowers or trunks. The field owns all 34 permanent plants. The quest owns only the three seeds.

Timing coverage lives in MoonflowerCycle.test.ts. Human visual review and final qualification are pending. EF2.4 covers Shell Cove.
