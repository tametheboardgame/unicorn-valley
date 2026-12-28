---
id: VALLEY-WP07C
title: Story House close-out
status: approved
autonomy: amber
depends_on: [VALLEY-WP07B]
parallel_safe: true
human_gate: Grouped visual and reading-flow acceptance for repairs; separate production release authority.
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Planning-only handoff preserves existing Story House catalogue, reading and return contracts; review actual implementation diff before qualification.
---

# VALLEY-WP07C · Story House close-out

## Objective

Verify and finish the 17 existing Story House titles from the title menu and Adventure entrance, preserving the published catalogue and the player’s own reading progress. The [Valley completion programme](../R6.5-VALLEY-STORY-AND-COMPLETION-ROADMAP.md#work-package-sequence) defines the scope. This package is the next planned work, not a claim that any reader work has begun.

## Scope and invariants

- Inventory the real catalogue and compare the 17 titles, chapter and navigation metadata, art and reader entry points. Flag discrepancies rather than silently creating, removing or renaming books.
- Play ordinary reading journeys from each entry: open, move forwards and backwards, finish, return, reopen and resume. Verify progress and existing save behaviour on fresh and existing disposable profiles.
- Check text legibility, layout, touch controls, portrait/landscape rotation, reduced motion and return destinations. Record reproducible defects and before/after evidence; repair actual issues in the reader or catalogue only as needed.
- Keep existing content IDs, storage keys, world routes, learned progress and save compatibility. Do not introduce new books, game areas or a new reader architecture; rights for broader distribution are a separate consideration. Later Story House expansion remains deferred.
- Use the Story House stream, coordinate any shared owners, and refresh against current integrated main. Do not merge unrelated work into this package.

## Validation and acceptance

Review the existing Story House discovery, library and reading service tests and browser story-home contract. Confirm each of the 17 titles has usable ordinary reading and return evidence; test both entry routes, progress restoration, interrupted reading and orientation. Test altered paths with real input; preserve existing assertions and budgets. Report native hardware observations separately from automated touch simulations.

Group any material gameplay/visual fixes for owner review; re-evaluate final cumulative test impact against the actual code diff. Obtain separate release authority and qualify the exact candidate, immutable preview, merge and production smoke under the established rules. Preserve the old game address and outstanding device acceptance.

After WP07C is qualified, hand off to WP08 whole-Valley polish. WP19I, WP18H and WP17 remain later completion gates. No new implementation or release is authorised by this planning record alone.
