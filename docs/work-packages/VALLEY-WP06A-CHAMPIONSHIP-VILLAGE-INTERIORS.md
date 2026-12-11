---
id: VALLEY-WP06A
title: Championship Village interiors
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP05T]
parallel_safe: true
human_gate: room_preview
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Walk-in doors, room exits, Continue and race-result dialogue in Championship Village
---

# Championship Village interiors

The World stream owns the venue scene registrations and local route changes. The first preview opens Champions Welcome and Athletes Clubhouse. Review both rooms before building Victory Café and the Unicart Showroom.

- Champions Welcome has a village map and directions to the stadium and Return Express.
- Athletes Clubhouse has a regional Cup display and a conversation that reflects whether the player is a finalist, a finisher or the champion.
- Players walk through the lit doors and leave through the marked exit. Leaving brings them back just outside the same door. Continue returns to the existing safe arrival point near the village station.
- The existing Express qualification, ticket, Grand Final entry and earned results are the baseline. Rooms read Adventure progress and grant no rewards. No new save location or migration is needed.
- Preview checks cover movement, mouse/touch entry and exit, read-only dialogue branches, both Continue paths and the existing Grand Final travel and race routes. Human review covers the layout, readability and discoverability before the next two rooms.

## First preview handoff

Review the pinned Cloudflare candidate on [World draft PR #385](https://github.com/tametheboardgame/unicorn-valley/pull/385). Use a qualified Adventure save, board the Grand Final Express from Platform 1 and follow the lit thresholds. The two rooms have distinct floor and wall treatments. Velvet points the way around the village, and Splash reads the saved Grand Final result at the Clubhouse. The review should cover the doors, room layout and dialogue readability on a tablet before the Café and Showroom are implemented.
