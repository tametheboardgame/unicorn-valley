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

The [approved service plan](EF2.1-BLACK-COAT.md) supersedes the earlier palette preview. The camera release landed at ad6f1bc5 with production smoke and post-merge CI passing. This branch incorporates that release.

## EF2.1 creator preview

Use custom colour inputs on landscape and portrait. Keep legacy colour IDs loadable. Initial creation asks for confirmation including when no marking is chosen. Preserve both marking and colour on named profiles at the draft and save boundaries. Local Node checks exercised pure black, named redesign, randomise, reset, none and legacy styles. Browser acceptance is outstanding.

## EF2.2 A and B preview

The Mane Attraction stands at (425, 585) with an approach at (425, 669). Walk inside and talk to Rosie to try mane and tail changes. The creator uses labelled colour controls. Confirming a changed hairstyle costs 2 Shimmers.

In the north-west grotto, play Echo’s three notes or use a glowing or completed save. Talk to the dwarf near (155, 334). The first conversation saves flag:hornsmith-door. Enter the opened door and speak to the smith again. Combine shape, enamel, bands and a jewel for 5 Shimmers. The optional hornWork string records enamel, bands and jewel indices. Missing or invalid values render as 000. Keep these option orders stable for existing saves.

Both interiors use the walkable village runtime and native game art. Cancelling is free. Review both prices, entrances, tablet layouts, rendered decorations after reload and exits before release. Bag ownership, profile editing and title retirement remain open.

## Release boundary

Keep My Unicorn during preview. No release without visual approval and qualification.
