---
id: EF2-COLOUR-CUSTOMISATION-DRAFT
title: EF2.1 and EF2.2 unicorn customisation services
status: in_progress
autonomy: amber
depends_on: [EF1-PLAYTEST-FIXES]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Custom-only colours, permanent markings, service-scoped appearance changes and Crystal Grotto navigation
---

# EF2.1 / EF2.2 · Unicorn customisation services

The [approved service plan](EF2.1-BLACK-COAT.md) supersedes the earlier palette preview. The camera release landed at ad6f1bc5 with production smoke and post-merge CI passing. This branch incorporates that release.

## EF2.1 creator

Use custom colour inputs on landscape and portrait. Keep legacy colour IDs loadable. Initial creation asks for confirmation including when no marking is chosen. Preserve both marking and colour on named profiles at the draft and save boundaries. Local Node checks exercised pure black, named redesign, randomise, reset, none and legacy styles. David approved the creator on 18 December after playtesting 7973f10.

## EF2.2 A and B

The Mane Attraction stands at (425, 585) with an approach at (425, 669). Walk inside and talk to Rosie to try mane and tail changes. The creator uses labelled colour controls. Confirming a changed hairstyle costs 2 Shimmers.

In the north-west grotto, play Echo’s three notes or use a glowing or completed save. Talk to the dwarf by the west arch. The first conversation saves flag:hornsmith-door. Enter the opened door and speak to the smith again. Combine shape, enamel, bands and a jewel for 5 Shimmers. The optional hornWork string records enamel, bands and jewel indices. Missing or invalid values render as 000. Keep these option orders stable for existing saves.

Both interiors use the walkable village runtime and native game art. Cancelling is free. Check both prices, entrances, tablet layouts, rendered decorations after reload and exits. Returning to the meadow from the salon is a single visit. Starting the creator later from the title must restore all categories.

## Room scale review · 18 December

Use the shared meadow path network at (570, 1050). The salon path passes to the right of the village sign. Rosie and the player face one another at the same scale. The Hornsmith stands below the height of the unicorn in the grotto and the workshop. Both rooms use resident name tags and a downward chevron for the exit. Check tapping the threshold, walking out using Leave, and returning to each host.

On a Cloudflare branch preview or a development server, use `?diagnostics=1&visit=salon` and `?diagnostics=1&visit=hornsmith` for direct room checks. These links do not grant currency, puzzle progress or door access. Verify the normal entrances separately from `?scene=meadow` and `?scene=brook`.

## Crystal Grotto playtest · 18 December

David approved Mane Attraction and the workshop interior at 42a3c8a. Keep the creator, salon, workshop layout and Crystalarium table art unchanged. Both Hornsmith appearances now use the painted character cutout in public/assets/unicorn/hornsmith.webp.

On a branch preview or development server use `?diagnostics=1&visit=grotto` for a temporary game with the arch open. Reload to start again. The ordinary save is separate. Talk to Echo, tap the open stone below the middle crystal from the near bank, then tap the numbered blue, aqua and lavender crystals in order. Each tap should walk into range and sound its note. Check the chime, glow, smith conversation, lit arch, workshop return and Brook stairs. Repeat with keyboard controls and check the normal Brook opening and save reload separately.

The back-wall plinths, pool rim and their approach points are defined in MicroLocationTraversalMaps. Keep a continuous walking lane between them with room for the click grid clearance on both sides. The route test covers each pair of stops. The Brook story test uses pointer input from the near bank through all three notes.

## Grotto follow-up · 18 December

David liked the layout at e56f4ec. The Crystalarium table now sits 56 game units further forward, with its art, collision and approach still using the same anchor. Check that walking to it from the workshop launches the board.

Talk to the Hornsmith before the song to see his portrait and hint. Once the song is complete, choose Done on his invitation to open the door. Dismissing the invitation with Escape leaves the door closed for another conversation. The door stays unlocked after a successful save. Returning from the workshop places the player at the west arch for that visit only. Leave via the stairs, then re-enter from Crystal Brook without reloading and check that the player starts beside the stairs.

## Echo and release scope · 18 December

David accepted the grotto follow-up at 6270766 and requested a final fix for standing on Echo before testing, merge and deployment. Echo's painted body sits above her feet. The traversal map now centres her obstacle on that body for both direct movement and tap routing. Keep the walkable space on all four sides, including the narrow lane beside the pool. When Echo is absent there must be no obstacle at her position.

Walk towards Echo from all four directions. Check that the unicorns stop apart and tapping Echo from the Brook entrance still opens her dialogue. The navigation test covers 156 ordered routes between 13 stops, including both sides of the pool approach and the ground around Echo. The creator and services browser tests cover physical separation, tap-to-talk, service restrictions, charging, leaving, re-entry and the workshop unlock.

PR #409 covers EF2.1 and EF2.2 A/B. The accepted preview passed CI 50280836699. Local route checks passed with the collision fix. Require the final revision to pass merge qualification and immutable preview smoke, then verify the main deployment. Record the merge and deployment references at the next integration checkpoint. Physical tablet replay remains separate.

EF2.2 C is next for Bag equipment and profile editing. Keep My Unicorn available until its replacements are ready in D. Eleanor's asset archive is separate in #411.
