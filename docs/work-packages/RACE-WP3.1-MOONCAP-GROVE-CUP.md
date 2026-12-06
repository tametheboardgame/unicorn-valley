---
id: RACE-WP3.1
title: Whispering Woods Cup and Crystal roster
status: in_progress
autonomy: amber
depends_on: [RACE-WP2.1]
parallel_safe: false
human_gate: woods-cup-tablet-preview
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: provisional
test_impact_scope: Woods Cup launch, score compatibility, Crystal race replacement, gate return and Just Games isolation
---

# Whispering Woods Cup and Crystal roster

The approved completion roadmap starts regional racing at Mooncap Grove. Use the shared exploration and race controls, existing Cup board and course IDs. Preserve the native touch targets, adventure appearance, personal bests, original pennant and trophies already awarded. Maintain the Meadow qualification for Crystal.

## First implementation

- The board at Mooncap Grove launches the original Mooncap Trail in Adventure. The race returns the player to Whispering Woods. The board reads Mooncap's existing saved Crystal-stage scores under their original keys and displays them in Woods standings. Crystal standings use the new roster.
- Brook Bridge Run replaces the Mooncap gate in Crystal. It uses the side-on race engine, two bridge spans, its own hurdles, seven sparkles, two boost zones and its own ribbons. It appears in the shared Just Games catalogue with practice isolation.
- The Woods roster is a draft with one playable event. Cup completion requires four scored events. Add two woodland courses and the forward-view lantern trail before asking for full Cup acceptance.

## Draft evidence

Initial local validation passed 924 unit tests, TypeScript, formatting, the architecture and project-state checks, the production build, the startup performance budget and the static asset smoke. The first Chromium journey opens the Woods board, races Mooncap Trail and reads the saved stage after returning. The remaining race and tablet journeys apply before completion.

## Continue from this checkpoint

- Revalidate the Woods clues in PR #352 independently. Review raceway paths, landscaping and an unassisted approach to the Cup board on a physical tablet.
- Build the other three events, register them in the shared catalogue and prove that the outdoor board links every gate, updates after a finish and retains the correct results after reload. Verify finishing fourth and winning in different replays. Confirm a returning player's legacy Mooncap result transfers to the Cup and their Crystal trophy remains in the bag.
- Qualify and request a merge decision after the complete Cup has passed its preview gate. The Beach layout and transport frontage are the next area package.
