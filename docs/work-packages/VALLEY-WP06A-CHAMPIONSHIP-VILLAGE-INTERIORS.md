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
test_impact_scope: Championship Village rooms, shared Adventure click navigation and companion presence, Express passenger presentation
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

## Eleanor’s companion and movement feedback

Every walkable Adventure scene now supplies its traversal map when it creates its player. Both Luma and click-to-walk attach to that same player automatically, using the scene’s actual bounds and collision geometry. The browser contract includes every walkable entry in the scene manifest and exercises each shop and clubhouse layout. Extend that contract when adding a new scene. Menu, race, activity and scripted scenes have their own controls.

Luma stays beside the player in shops, small rooms, race hubs and Championship Village when she is following. Her Talk target leaves the player’s path clear. On the Express she rides beside the player only when she is following. A home or pre-hatch save leaves the seat free. Her existing saved choice and the Express qualification remain in force. The [direct Championship Village preview](https://preview-wp06a-championship-v.unicorn-valley.pages.dev/?scene=wp06a-review) opens on a separate disposable branch with an isolated playtest save. Append `&luma=home` to check the empty train seat and visit without Luma.

## Eleanor’s room and artwork feedback

The village and both rooms use the shared Adventure HUD. The scene-manifest check catches a walkable location without shared HUD configuration. The Clubhouse uses the same artwork as each regional Cup hub and victory ceremony. Crystal Brook has its own faceted crystal trophy.

The Café façade and collision use the same footprint, and a resident’s personal-space adjustment checks world collision before moving the player. The shared unicorn renderer removes the faint background from all six painted horn tiles before drawing any pose or creator thumbnail.
