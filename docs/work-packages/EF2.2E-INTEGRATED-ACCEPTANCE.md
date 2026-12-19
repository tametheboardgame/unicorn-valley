---
id: EF2.2E
title: Integrated unicorn customisation acceptance
status: in_progress
autonomy: amber
depends_on: [EF2.2C, EF2.2D]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: New Game and Continue, save protection, both shops, Bag, race presentation, touch layouts, Echo and the workshop
---

# EF2.2E · Integrated acceptance

[World PR #412](https://github.com/tametheboardgame/unicorn-valley/pull/412) follows [#409](https://github.com/tametheboardgame/unicorn-valley/pull/409) at `2dfe84a9`. David approved [the Bag](EF2.2C-BAG-PROFILE.md) at `f667603` and [menu and identity](EF2.2D-MENU-AND-IDENTITY.md) at `87a02dc`. Approval covers the player experience. Merge and production deployment require separate authorisation.

## Code and economy review

- New Game retains the full maker and permanent marking warning. Continue and a direct creator link honour the saved identity. Normal writes preserve both marking fields, including absent legacy fields and a deliberate choice of no marking. Only a confirmed reset clears them.
- The Bag rechecks paused exploration, ownership and the adventure at confirmation. It can rename and change accessories for free. The starting item and both ribbons remain distinguishable in the wardrobe. The player and name tag refresh together.
- Rosie changes mane and tail only. The workshop changes only horn shape, enamel, bands and jewel. Both use the same treatment save function. It checks the latest adventure and wallet, rejects unchanged work and commits the appearance and cost together. The workshop checks the same song records as the grotto and requires the existing door conversation.
- Keep the prices from #409. Hair costs 2 Shimmers, the price of the Starlight Bow. Horn work costs 5, between the Moonflower Hair Clip at 4 and the Rainbow Neck Ribbon at 6. A player with 12 can buy the bow and both treatments and retain 3. Revisit earnings in EF2.6 and EF2.7. No prices, rewards, unlock steps or save schema changed.
- No changes to Story House, Just Games, the Crystalarium board, shared CI rules or the scene manifest. The World stream owns the review and its [state](../streams/state/world.json).

## Evidence on 19 December

- 65 local Vitest checks across ten files passed. Biome formatting and lint passed for all twelve touched code and test files. The integrated test uses one adventure across creation, a real shop purchase, Bag rename, salon, workshop and reloading. It seeds completed quest and door progress. The Crystal Grotto story tests separately play the notes and check completion. Other tests cover old discovery records, cancellation, stale previews, repeated purchases, insufficient funds and storage failures.
- [Run 50359483529](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50359483529) on the approved D revision passed static, unit, build, whole-game smoke, cross-browser and five Chromium groups. Chromium 3 failed at the final salon assertion. The test was waiting for the full maker to reopen for a named player. It now requires the returning title screen, the absence of the maker, the saved hair and the exact remaining balance. Keep the normal timeout and full suite.
- Earlier desktop checks and previews are recorded in C and D. Physical tablet replay remains unverified. The final revision still needs full GitHub qualification and a current main check.

## Roadmap ownership

[CI run 50474268903](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50474268903) stopped at the ownership check because [the artwork draft](https://github.com/tametheboardgame/unicorn-valley/pull/411) also edits the shared Eleanor roadmap. Leave that file to #411. The World state and this record track #412. The repository ownership checks passed locally against the other five open PRs after removing the shared edit.

When reconciling the roadmap, mark EF2.1 and EF2.2 A/B as shipped in #409, and C/D as approved in #412. Keep E open until qualification and release are verified. Preserve Eleanor’s artwork references, the hair-only salon and the existing treatment prices.

## Release checks

1. Try New Game, cancel then confirm the marking warning, reload and Continue. Check legacy colours and no marking on a returning profile.
2. In both tablet orientations use the Bag to rename, preview, cancel and restore an owned item. Check the name and appearance in a race. Confirm the Bag editor is unavailable during activities.
3. Visit Rosie and cancel, then pay once for a change. In the grotto check the locked clue, three notes, door conversation and re-entry via the Brook. Revisit the workshop after reloading and check that a changed design costs exactly 5 Shimmers. Check keyboard and touch controls.
4. Require a green Merge Gate for the current commit, fresh main and the required preview smoke. Confirm owner release authority before merging. Verify main deployment and post-merge smoke afterwards. The next design package is EF2.3, Moonflower Glade.
