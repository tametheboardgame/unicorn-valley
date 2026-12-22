---
id: EF2.1
title: Unicorn customisation services and permanent identity
status: complete
autonomy: amber
depends_on: [EF1-PLAYTEST-FIXES]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Documentation-only handoff and agreed EF2.1/EF2.2 customisation service plan
---

# EF2.1 / EF2.2 · Unicorn customisation services

Approved by David and Eleanor on 15 December 2026. Replaces the earlier Black preset / combined preset and picker plan. Preserve the remaining EF2.3–EF3.4 roadmap identifiers, the existing-game scope, and the current completion gates. [Feedback roadmap](ELEANOR-FEEDBACK.md). [World PR #409](https://github.com/tametheboardgame/unicorn-valley/pull/409) merged into main at `2dfe84a9`. The [integrated review](EF2.2E-INTEGRATED-ACCEPTANCE.md) records the accepted service boundaries.

## EF2.1 · Initial creator and identity

- Remove visible fixed colour palettes. Offer independent touch-friendly custom colour pickers for body, eyes, mane, tail and markings; support the full RGB range including pure black. Preserve the current painted look, readable eyes, outlines, highlights and accessories. Continue accepting legacy preset identifiers in saves; do not reinterpret existing colours or markings. No unnecessary save migration.
- Choose initial coat, eyes, mane, tail, horn, marking and accessory. Explicitly warn and confirm before completing initial creation: “Your marking is part of what makes your unicorn unique. Choose carefully, because it will stay with you throughout your adventure!” Both marking design and colour (including no marking) become permanent. Preserve the marking of existing named unicorns. Enforce immutability in the actual mutation path, not solely in the UI.
- Reuse the existing creator draft, shared appearance registry, renderer and save service. Preview and cancel without mutation. Retain reset/randomise where compatible with the custom-only picker design; confirm any changes to randomisation with the owner if needed.

## EF2.2 · In-world services, in delivery order

### A. The Mane Attraction, Rainbow Meadow

- Confirmed name and location: immediately above the Sunbeam Village direction sign in the open grass on the western side of Rainbow Meadow, left of the windmill, from the owner screenshot supplied 15 December. Exact authored coordinates and footprint are to be established against the existing map; do not move the sign, windmill or other landmarks unnecessarily.
- A small welcoming salon cottage with an entrance path and interior featuring mirrors, styling stations, colour potions and seating. Review exterior positioning and interior before final visual acceptance. Preserve existing NPC routes, nearby vegetation, gateway access, map bounds, and movement/collision contracts.
- David’s final salon design limits Rosie to mane and tail style and colour. Coat and eye colour remain part of initial creation. Reuse the shared creator preview and a service-scoped draft, with confirm and cancel; return to the salon entrance safely. No marking or horn changes.

### B. The Hornsmith, Crystal Grotto

- Eleanor's choice: horn work belongs in Crystal Brook because it resembles crystal craft. The workshop is inside the existing Crystal Grotto (also called Crystal Cavern). Owner preference is a dwarf or another non-unicorn artisan; begin with a friendly dwarf-style crystal craftsperson, subject to character visual approval.
- Rework the cavern layout with a dedicated workshop alcove, workbenches, tools, crystal displays and horn design examples. Preserve Echo, the pool, the three musical crystals, the Crystalarium table, existing quest behaviour, and clear walking/return routes. Do not duplicate the crystal puzzle or move the table without verifying its access and interaction contracts.
- Unlock the Hornsmith's horn customisation services after the existing three-crystal musical puzzle is completed. Reuse the existing persisted grotto completion state (verify the appropriate flag in CrystalGrottoStoryService), including existing saves that have already completed it. Before completion, give a clear discoverable clue rather than creating an unreachable service. Test first completion, pre-completion lock, repeat visits and reload. Limit changes to horn styles/decorations; use existing styles initially and review any new decorative variants before expansion.

### C. Bag accessories and profile

- Keep the existing Sunbeam Village accessory shop and purchases. From the Bag, allow equip/remove/swap of owned accessories whenever outside active races or activities, plus rename from the profile. Preserve all existing equipped and owned items, and handle initial/free accessories consistently without charging again. Do not open unrelated cosmetic fields or change currency balances.
- Separate ownership from equipment; test unowned selections, repeated actions, cancellation, reload and appearance across races and exploration.

### D. Remove title-menu My Unicorn

- Only remove the My Unicorn title-menu action after salon, Hornsmith and Bag services are playable. Keep initial creation for new games, preserve existing saves and ensure no other route can edit permanent markings. Do not change Continue, Story House, Just Games or other unrelated navigation.
- Services use the established shared renderer/creator draft and scoped save updates; do not introduce competing appearance systems. Preview before confirming, allow cancellation and return to the correct entrance. Use the canonical interaction, scene, overlay and persistence contracts.

## Economy and validation

Rosie charges 2 Shimmers and the Hornsmith charges 5. Keep these prices for the economy review with no unapproved charges, currency changes or arbitrary new progression requirements. Deliver the approved customisation functionality before moving onto EF2.3. Retain physical-tablet EF1 replay as separate evidence. Check creator and each service on desktop, tablet portrait and landscape, touch and keyboard; verify old/new save parsing, independent colours (including black), permanent marking enforcement, save/reload, ownership, navigation, quest completion and race appearance. Review before/after captures and owner feedback for salon, cavern and artisan, then reconcile test impact, architecture, and stream evidence. No merge or deployment before the exact-head full qualification and explicit owner release approval.

## Integration record

[PR #409](https://github.com/tametheboardgame/unicorn-valley/pull/409) shipped the creator, salon, Hornsmith and grotto. [PR #412](https://github.com/tametheboardgame/unicorn-valley/pull/412) covers Bag, menu and identity changes. See [EF2.2E](EF2.2E-INTEGRATED-ACCEPTANCE.md) for the reviewed prices, evidence and release checks.

[EF2 release record](EF2-ACCEPTANCE.md#release-evidence) · Merged and deployed. Physical tablet replay remains separate.
