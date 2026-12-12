---
id: VALLEY-WP06B
title: Starlight Arcade
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP05T, VALLEY-WP06A]
parallel_safe: false
human_gate: arcade_preview
mini_game_platform_impact: new - pearl-pitch - world-first
test_impact_stage: provisional
test_impact_scope: First Beach visit, Pearl Pitch, arcade tickets and prizes, touch retry and return, companion movement and Continue
---

# Starlight Arcade

The World stream owns the pier entrance and cabinet placement. After reviewing the free-play cabinet prototype, David approved Pearl Pitch and a prize counter on 12 December 2026.

- The arcade is available on the first Beach visit. Walk or tap through the lit entrance and return to the pier through the marked exit.
- Pearl Pitch gives the player five pearls. Lining up the pearl with the drifting ring awards one point, or two for the bullseye. Rounds are free. The cabinet converts completed-round points into arcade tickets. Just Games exposes the same game for practice.
- The prize counter trades tickets for the Moon Shell Pin and Pier Lantern Charm. Each can be redeemed once and appears in the Bag. Tickets and redemptions are saved together with the existing Adventure profile. Shimmer, quests and the Beach Continue point are preserved.
- Back returns to the cabinet. Retry starts with five fresh pearls. Play from Just Games uses the same rules and keeps rewards within the cabinet context.
- The shared exploration HUD, click-to-walk and Luma apply inside the arcade. The façade, walls and cabinets share the room's solid traversal layout.

## Qualification and sequencing

The arcade builds on the accepted WP06A walkable scene, HUD and companion contracts. The World stream owns the shared registry edits and will integrate WP06A before rechecking the WP06B diff against main. Review the cabinet labels, retry, return and pier exit on a tablet before qualifying this package. The disposable direct preview must use separate save keys.

Checks cover cabinet and counter geometry, Just Games isolation, a complete cabinet round, idempotent ticket awards, a single prize debit, rejected writes, reload, safe Continue and the pier return with Luma. Beacon Beats follows after review of the first cabinet and prize loop.
