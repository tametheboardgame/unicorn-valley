---
id: RACE-WP1
title: Race hub routes and unlock clues
status: in_progress
autonomy: green
depends_on: [RACE-WP0]
parallel_safe: true
human_gate: hub-preview-and-release
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Existing hub entry, unlock clues, saved hub restoration and return routes
---

# RACE-WP1 - Race hub routes and unlock clues

On 30 November 2026 David paused Crystalarium and authorised work on the existing racing hubs and systems. The [racing roadmap and inventory](https://github.com/tametheboardgame/unicorn-valley/pull/356) cover the two hubs, five regular courses and Nova's tutorial.

## First implementation

- Crystal Cup Raceway saves a normal world checkpoint. Continue now recognises that checkpoint and registers the existing on-demand scene before opening it.
- A locked Crystal Cascade offers **Check unlock** at the start gate. The clue sends players to Nova's tent and Sunrise Sprint at Rainbow Run Race Hub. The ready state retains the existing **Start race** action.
- The Rainbow Run course board describes the main gate, the Petal Parade sign and the Rainbow Cup event board. The Cup's start clues point to the corresponding hub or course entrance.
- Keep the existing unlock conditions, saved race records, five courses, Nova tutorial and Adventure/Just Games session behaviour.

## Follow-up

The local browser contracts cover the Brook entrance, locked clue, saved hub resume and Brook return. With a previously eligible save, they launch Crystal Cascade through the gate, exit and re-enter, finish the course with keyboard input, record the time and finisher ribbon, and return to the hub.

1. Verify Nova's first race and the Sunrise unlock through the actual quest hand-off. Check the regional Mooncap Trail and Shoreline Surge journeys against their progression records.
2. Record any controls, result clarity, Cup or Just Games isolation problems before changing shared race behaviour. Keep independent slices in reviewable draft PRs.
