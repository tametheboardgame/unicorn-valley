---
id: VALLEY-WP06A
title: Championship Village interiors
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP05T]
parallel_safe: true
human_gate: room_preview
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Championship Village rooms, café purchases, champion-only Unicart cosmetics, shared Adventure navigation and Luma, Express passengers
---

# Championship Village interiors

The World stream owns the venue scene registrations and local route changes. David accepted the Champions Welcome and Athletes Clubhouse preview on 11 December 2026 and authorised the Victory Café and Unicart Showroom.

- Champions Welcome has a village map and directions to the stadium and Return Express.
- Athletes Clubhouse has a regional Cup display and a conversation that reflects whether the player is a finalist, a finisher or the champion.
- Victory Café sells Berry Buns, Star Biscuits and Pink Lemonade for the existing Shimmer currency. Purchases go into the Food pocket.
- The Unicart Showroom displays the Blossom, Crystal and Golden models. Champions can pay Bean in Shimmer for paint jobs and accessories for their earned kart. Owned options can be refitted for free, and the fitted look appears in the showroom and Grand Final replays.
- Players walk through the lit doors and leave through the marked exit. Leaving brings them back just outside the same door. Continue returns to the existing safe arrival point near the village station.
- The existing Express qualification, ticket, Grand Final entry and earned results are the baseline. Adding a style to a kart requires the earned item. Paint and accessories are cosmetic. The saved style is optional on the existing player profile, so older saves still work and the rooms require no new save location.
- Preview checks cover movement, mouse/touch entry and exit, read-only dialogue, both Continue paths and the existing Grand Final travel and race routes. Human review covers the layout, readability and discoverability.

## First preview handoff

The accepted first preview featured the lit doors, room layouts and dialogue. Velvet points the way around the village, and Splash reads the saved Grand Final result at the Clubhouse.

## Eleanor’s companion and movement feedback

Every walkable Adventure scene now supplies its traversal map when it creates its player. Both Luma and click-to-walk attach to that same player automatically, using the scene’s actual bounds and collision geometry. The browser contract includes every walkable entry in the scene manifest and exercises each shop and clubhouse layout. Extend that contract when adding a new scene. Menu, race, activity and scripted scenes have their own controls.

Luma stays beside the player in shops, small rooms, race hubs and Championship Village when she is following. Her Talk target leaves the player’s path clear. On the Express she rides beside the player only when she is following. A home or pre-hatch save leaves the seat free. Her existing saved choice and the Express qualification remain in force. The [direct Championship Village preview](https://preview-wp06a-championship-v.unicorn-valley.pages.dev/?scene=wp06a-review) opens on a separate disposable branch with an isolated playtest save. Append `&luma=home` to check the empty train seat and visit without Luma.

## Eleanor’s room and artwork feedback

The village and both rooms use the shared Adventure HUD. The scene-manifest check catches a walkable location without shared HUD configuration. The Clubhouse uses the same artwork as each regional Cup hub and victory ceremony. Crystal Brook has its own faceted crystal trophy.

The Café façade and collision use the same footprint, and a resident’s personal-space adjustment checks world collision before moving the player. The shared unicorn renderer removes the faint background from all six painted horn tiles before drawing any pose or creator thumbnail.

## Café and Showroom review

The latest URLs are on [World PR #385](https://github.com/tametheboardgame/unicorn-valley/pull/385). Start in the village to find the lit doors, or add `&room=cafe` or `&room=showroom` to the direct preview to start indoors. Add `&result=champion` to the showroom link to see the earned kart. The shortcuts are on the disposable preview branch and use an isolated playtest save.

David asked for paid café treats and champion-only Unicart cosmetics after reviewing the two rooms. This includes shop purchases and fitting existing options. Free driving remains in the later scope.

Try buying a treat from Cinnamon, fitting paint and an accessory with Bean, then reopening the showroom. The direct links start with 24 playtest Shimmer and keep purchases on reload. Append `&reset=1` to reset the isolated playtest. All four rooms use the shared Adventure HUD, Luma, click-to-walk and collision. The shops preserve the saved Continue location.

## Product acceptance and qualification

David accepted the café and showroom playtest on 11 December 2026 and asked to continue to the next part. The verified purchase preview is [available here](https://7e6cdca5.unicorn-valley.pages.dev/?scene=wp06a-review). The product build excludes the disposable preview shortcuts.

Reviewed the cumulative change across scene registration, traversal, companion placement, HUD, collision, economy, optional save fields and race presentation. The new purchase tests cover debit, repeat and free refitting, the earned-item gate and rejected writes. The retained travel and movement checks cover first entry, safe Continue, room and Express returns, touch routes and dialogue. All 1,007 local unit tests and the build, format, architecture, static smoke and performance checks passed. The PR holds the exact-head hosted qualification and integration evidence.
