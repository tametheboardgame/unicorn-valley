---
id: RACE-WP0
title: Existing racing inventory and baseline
status: complete
autonomy: green
depends_on: []
parallel_safe: true
human_gate: none
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Existing Adventure and Just Games racing baseline, hub access, progression and touch controls
---

# RACE-WP0 - Existing racing inventory and baseline

## Scope and order

The [consolidated racing programme](../../ROADMAP.md#consolidated-racing-programme) follows Crystalarium C23C/C24. This inventory and baseline run against `main` at `e8b8383dc874f06314d52060ae48e43c1a8a47f8` on 30 November 2026. The scope is the two hubs, five existing regular courses, Nova's tutorial and their current Just Games integration.

## Adventure routes and progression (historical 30 November baseline)

| Experience | Local route | Eligibility and outcome |
| --- | --- | --- |
| Nova's first race | Rainbow Meadow → Rainbow Run → tutorial → Rainbow Run | Talk to Nova and follow her quest. Report the result to Nova to advance to Sunrise Sprint. |
| Sunrise Sprint | Rainbow Meadow → Rainbow Run → course → Rainbow Run | Complete Nova's first-race quest. A finish opens Crystal Cascade. |
| Petal Parade | Rainbow Meadow → Rainbow Run → course → Rainbow Run | Available at the hub. Has its own finish and podium keepsakes. |
| Crystal Cascade | Crystal Brook → Crystal Cup Raceway → course → Crystal Cup Raceway | Finish Sunrise Sprint. A returning save with a Crystal Cascade result remains eligible. |
| Mooncap Trail | Mooncap Grove in Whispering Woods → course → Whispering Woods | Discover Whispering Woods. Has a Root Hop shortcut and its own finish and podium keepsakes. |
| Shoreline Surge | Starlight Beach → course → Starlight Beach | Complete Skipper's Follow the Wind route. Has its own finish and podium keepsakes. |
| Rainbow Cup | Event board in Rainbow Run | Lists all five regular courses and their unlocks. Five finishes earn the cottage pennant, irrespective of position. |

Rainbow Cup is the championship. Crystal Cup Raceway is the hub reached from Crystal Brook. The regional launches return to their respective areas. The Cup has its own board and launch context. The registered Rainbow Run Racing game in Just Games uses the shared racing implementation and sandbox session contract.

## Checked baseline

- 65/65 racing unit contracts passed across 16 files, including course identity, records, Crystal Cascade progression and balance, Nova's tutorial and Rainbow Cup completion.
- 17/17 Chromium checks passed. Coverage included Rainbow Run entry and exit on desktop, tablet and phone, Sunrise Sprint result controls, touch steering and jumping in both orientations, hybrid touch input, visible regional entries, Mooncap Trail's shortcut, a Crystal Cascade win using ordinary race controls and Nova's picnic interaction.
- Some browser checks start from prepared saves or launch scenes through diagnostics. Fresh-save unlocks, regional all-the-way-through returns and Just Games persistence isolation need journey-level verification.

## Handoff to the hub pass

1. Correct the stale Sunrise Sprint and Petal Parade destination clues in `RainbowCup.ts` and the Sunrise Sprint prerequisite clue in `RaceProgression.ts`. They still refer to Rainbow Meadow after the starts moved to Rainbow Run. Include the locked, ready and already-finished states when comparing the Cup, hub and quest copy.
2. Walk the Meadow → Rainbow Run and Brook → Crystal Cup approaches from player-facing entry points. Record the first sign or NPC that tells a player where to go, the locked and ready interactions, and the routes after finishing or leaving a race. Include a returning save and check where reload resumes.
3. Record the two regional approaches and outcomes before changing them. Verify Shoreline Surge against the Skipper quest and journal work in [PR #351](https://github.com/tametheboardgame/unicorn-valley/pull/351).
4. Use the same course IDs and existing completion records for the later course, progression and Just Games passes. Confirm the Cup's unlock clues and return behaviour, an Adventure finish after reload, and that a Just Games finish leaves Adventure records, unlocks and rewards unchanged.

Crystalarium remains tracked through [C23C](https://github.com/tametheboardgame/unicorn-valley/pull/346) and the [C24 playtest record](https://github.com/tametheboardgame/unicorn-valley/issues/355).

## Supersession and hand-off (8 December 2026)

The initial inventory and baseline exercise is complete; the original routes and scores above describe 30 November, not current gameplay. December's UV-D032 supersedes the earlier two-hub roster and sequencing. Follow RACE-WP2.1, RACE-WP1.1 and RACE-WP3.1 for the three released Cups. The Beach frontage and Shoreline Surge hub shipped in #368; Beach Cup and Grand Final remain outstanding. Carry open journey-level, save-isolation and physical tablet checks through the progression audit and WP19I/WP18H. Consolidated from superseded documentation PR #356.
