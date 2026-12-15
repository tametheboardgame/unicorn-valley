---
id: EF2-COLOUR-CUSTOMISATION-DRAFT
title: EF2.1 and EF2.2 colour customisation preview
status: in_progress
autonomy: amber
depends_on: [EF1-PLAYTEST-FIXES]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Preset and custom coat, eye, mane, tail and marking colours
---

# EF2.1 / EF2.2 · Colour customisation

Owner expanded the Black coat request on 15 December to every colour picker and custom colours. Keep existing presets and IDs, default appearance and save shape. Add Black to body, eyes, hair (mane and tail) and markings. Each category has its own native colour picker with six-digit RGB input and canonical lower-case hex storage. Existing saved values stay valid. Invalid values fall back to existing defaults. Randomise remains preset-based. Native picker changes apply to the unsaved creator draft; existing save, restore and cancel actions remain authoritative. Pure black custom coats retain painted highlights and outlines via the dark coat renderer. No horn/accessory colour controls are introduced because these categories currently choose styles only. No change to mechanics or economy.

Existing registry round-trip checks, desktop creator save/reload and portrait creator checks extended. Verify independent colours, old saves, cancellation, dark/light surroundings and race appearance. Visual approval remains separate from automated checks. Integration checkpoint #408 must land before finalising #409; reconcile the canonical roadmap/package and stream record after refreshing to main. No local browser validation claimed.
