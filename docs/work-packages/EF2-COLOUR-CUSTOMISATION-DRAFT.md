---
id: EF2-COLOUR-CUSTOMISATION-DRAFT
title: EF2.1 and EF2.2 unicorn customisation services draft
status: in_progress
autonomy: amber
depends_on: [EF1-PLAYTEST-FIXES]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Custom-only colours, permanent markings, service-scoped appearance changes and Bag equipment
---

# EF2.1 / EF2.2 · Unicorn customisation services

Owner expanded the Black coat request on 15 December to every colour picker and custom colours. Keep existing presets and IDs, default appearance and save shape. Add Black to body, eyes, hair (mane and tail) and markings. Each category has its own native colour picker with six-digit RGB input and canonical lower-case hex storage. Existing saved values stay valid. Invalid values fall back to existing defaults. Randomise remains preset-based. Native picker changes apply to the unsaved creator draft; existing save, restore and cancel actions remain authoritative. Pure black custom coats retain painted highlights and outlines via the dark coat renderer. No horn/accessory colour controls are introduced because these categories currently choose styles only. No change to mechanics or economy.

Existing registry round-trip checks, desktop creator save/reload and portrait creator checks extended. Verify independent colours, old saves, cancellation, dark/light surroundings and race appearance. Visual approval remains separate from automated checks. Integration checkpoint #408 must land before finalising #409; reconcile the canonical roadmap/package and stream record after refreshing to main. No local browser validation claimed.

## Superseding owner direction · 15 December 2026

The previous implementation is a successful draft preview, not the final acceptance target. David and Eleanor approved the custom-only colour picker approach and in-world services. See the revised [canonical roadmap and bounded plan on integration PR #408](https://github.com/tametheboardgame/unicorn-valley/blob/a5bf7ac181ab290a24e56e1cb8866f8000ca2925/docs/work-packages/EF2.1-BLACK-COAT.md). Remove visible fixed presets, retain legacy save IDs, confirm immutable marking design and colour at initial creation. Add The Mane Attraction in Rainbow Meadow immediately above the Sunbeam Village sign (owner screenshot), for coat, eyes, mane and tail. Add a non-unicorn, dwarf-style Hornsmith's workshop in Crystal Grotto; expand the cavern while preserving Echo, the three crystals, pool and Crystalarium, and unlock services through the existing completed crystal song including old saves. Keep the Sunbeam accessory shop; equip owned accessories and rename through the Bag. Remove My Unicorn only once all replacements work. Service-scoped previews, cancellation, actual save-level marking protection and visual acceptance are required. Pricing deferred to an agreed economy review. Do not merge the previous preset-based preview. Refresh after #408 integrates, then implement and qualify the revised scope. EF2.3–EF3.4 unchanged.
