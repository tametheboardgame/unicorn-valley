---
id: EF2.2C
title: Bag accessories and profile
status: complete
autonomy: amber
depends_on: [EF2.1]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Bag profile, accessory ownership, shop handoff, exploration appearance and persistence
---

# EF2.2C · Bag accessories and profile

This World package follows [EF2.1 and EF2.2 A/B](EF2.1-BLACK-COAT.md). [PR #409](https://github.com/tametheboardgame/unicorn-valley/pull/409) landed at `2dfe84a9a262da7caab66a466551cda3dd4d9308`. Its qualification ran in 50317267888, deployment smoke in 50324891436 and the post-merge check in 50324891341.

## Playtest

- Open the Bag while exploring. Check the four pockets, both balances, item details, scrolling and food. Use Name & accessories to preview a different look, try a new name and cancel. Reopen and confirm that nothing changed.
- Swap between the two shop ribbons, choose No accessory and put the starting accessory back on. Check that the unicorn and name above it update on returning to play and that the shop still recognises the right item. Check the next race too.
- On a preview hostname, `/?diagnostics=1&scene=meadow&visit=bag` gives Starlight a crown and four owned shop items in memory for that page load. Refresh resets this sample. Use an ordinary preview adventure for persistence checks.

## Save and navigation contract

- Keep ownership in the existing inventory. The shop item ID distinguishes the two ribbons sharing one art style. Preserve an existing free choice on the first swap or removal in either the Bag or the shop. A named legacy save with no accessory field uses its existing default flower.
- Store remembered creator styles in the optional appearance string `creatorAccessories`. Keep the existing `shopAccessoryItemId` only for a worn purchase. Neither field grants purchases. Retain the existing save schema and painted player renderer.
- Allow a named profile in paused exploration only. Recheck context, adventure creation time and ownership at confirmation. One save updates the normalised name and accessory together. Leave markings, hair, horn work, balances and progression alone. Cancel, Escape and failed writes leave the player unchanged.
- The initial creator remains available for New Game. [EF2.2D](EF2.2D-MENU-AND-IDENTITY.md) retired the returning player’s full editor. EF2.8 summons the Bag on demand. Decoration was retired.

## Validation

- Targeted local Vitest run across BagProfile, TwinkleWardrobeService, profileRedesign, SaveService and formatShimmers passed 29 tests. Biome formatting and lint passed for the touched source and test files.
- Browser coverage in `tests/play/r6.5-wp18e-bag-map-food.spec.ts` exercises touch preview, cancellation, portrait confirmation, meadow and race name tags, reload, removal and Escape. Recheck the existing Bag, Map, food, shop and race contracts before release.
- Desktop preview 13bd61e confirmed live bow preview, Cancel restoring the original name and crown, fitting the Moonflower Clip, the updated name tag on the meadow player, Escape returning to the Bag and the sample resetting on reload. The shared currency check flagged an interpolated balance variable. The badge now calls the shared formatter inline.
- David approved the Bag at `f667603` on 18 December. This preview confirmed a fresh adventure, removal and re-equipping of the starter crown, Continue after reload and the updated name and crown in a race. [EF2.2D](EF2.2D-MENU-AND-IDENTITY.md) follows in the same draft. Physical tablet feedback remains outstanding. [EF2.2E](EF2.2E-INTEGRATED-ACCEPTANCE.md) records the integrated review and remaining release gates.

[EF2 release record](EF2-ACCEPTANCE.md#release-evidence) · Merged and deployed. Physical tablet replay remains separate.
