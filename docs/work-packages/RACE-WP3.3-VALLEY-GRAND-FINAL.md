---
id: RACE-WP3.3
title: Valley Grand Final
status: approved
autonomy: amber
depends_on: [RACE-WP2.1, RACE-WP3.1, RACE-WP3.2]
parallel_safe: false
human_gate: grand-final-preview-and-release
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: reviewed
test_impact_scope: Planning only - preserve existing Cup completion and score, course identities, Adventure and Just Games isolation, persistent race results and gate returns; final implementation review required
---

# Valley Grand Final

Next bounded World package under [UV-D032](../../DECISIONS.md#uv-d032---complete-the-valley-and-its-four-cups) and the [approved completion roadmap](../../ROADMAP.md#finish-the-existing-game-before-expansion). Base: released Beach Cup PR #371, `89632d03af53b692d4543d868af57cd18592f05d`. This checkpoint defines the planned slice only, not implemented or tested finale gameplay.

## Scope

- Unlock the Grand Final when all sixteen canonical regional Cup events have a recorded finish, irrespective of finishing place. Cup wins retain their own trophy requirements; do not require all four trophies to enter.
- One longer replayable race through all four regional landscapes, with consistent authored transitions and existing race controls. Final course route, visual treatment and entrance require owner preview feedback.
- Preserve all existing Cup events, save records, earned rewards, personal bests and Adventure progression. Record permanent finale completion at any finishing place; award the final trophy for a win. Keep the Valley explorable and the finale replayable.
- Use the existing race launch, result, reward, persistence and return contracts where suitable. Do not create a new region, unlock transport or introduce unrelated expansion.
- Validate exact sixteen-event access (including missing one finish and non-winning finishes), migration/Continue, all outcomes, trophy idempotence, replay, save isolation, and keyboard/tablet journeys. Review the actual diff before final qualification. Existing Beach, Cup, racing, and Just Games contracts remain mandatory.
- Owner visual acceptance, separate merge and deployment approval, exact-head full CI and automatic immutable candidate smoke before release. Verify production deployment and smoke; reconcile integration records before the next dependent package.

## Handoff

The existing-game progression audit remains active. Begin substantive finale work only after this integration checkpoint is qualified and merged. Physical-device breadth and final existing-game readiness remain separate gates. No runtime, tests, test policy or shared registry edits are included in the planning checkpoint.
