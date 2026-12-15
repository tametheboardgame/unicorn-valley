---
id: EF2.1
title: Black unicorn coat preset
status: approved
autonomy: amber
depends_on: [EF1-PLAYTEST-FIXES]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Documentation-only release handoff and approved Black coat plan
---

# EF2.1 · Black unicorn coat

World stream. Add a single Black coat preset to the existing shared cosmetic registry; preserve default and all existing IDs, save shape, mane/tail/eye/accessory choices and race mechanics. Use the same painted player art across creator, exploration and races. Retain visible eyes, outlines, shading and hooves on bright and dark scenery. Start with a near-black neutral charcoal rather than flat pure black; visual approval decides the final shade.

Review the shared creator layout at desktop and tablet portrait/landscape with the ninth swatch; verify save/Continue, wardrobe preview/cancel if applicable, and a race. Add registry/parser round-trip coverage and review existing creator and production art browser contracts. No custom RGB picker in this package (EF2.2 follows); no new artwork or mechanics. Keep physical-device EF1 replay separate. Draft preview first; after visual approval, review tests and qualify exact head before merge and production deployment authorisation.

## Integration review boundary

The integration PR reviews the documentation-only handoff, not the Black coat implementation. The separate World draft #409 carries its own provisional implementation impact assessment; it must be reconciled against the actual diff after owner visual acceptance before final qualification. The preview does not change the integrated release status.
