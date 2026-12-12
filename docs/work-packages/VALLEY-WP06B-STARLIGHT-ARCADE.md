---
id: VALLEY-WP06B
title: Starlight Arcade
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP05T, VALLEY-WP06A]
parallel_safe: false
human_gate: arcade_preview
mini_game_platform_impact: new - starlight-reels - world-first
test_impact_stage: provisional
test_impact_scope: First Beach visit, Pearl Pitch and Starlight Reels, sparkle entry, arcade tickets and prizes, touch retry and return, companion movement and Continue
---

# Starlight Arcade

The World stream owns the pier entrance and cabinet placement. David approved the first Pearl Pitch and prize counter build, then asked for more cabinets, a slot-style game and sparkle entry.

- The arcade is available on the first Beach visit. Walk or tap through the lit entrance and return to the pier through the marked exit.
- Pearl Pitch gives the player five pearls. Lining up the pearl with the drifting ring awards one ticket, or two for the bullseye.
- Starlight Reels lets the player stop each of three cycling reels. Each star earns one ticket and three stars earn six tickets.
- Both cabinets charge one sparkle per round using the existing Shimmer balance. Entry shows the cost and balance before charging. Returning to an unfinished paid round restarts it without a second charge. Both games are available in Just Games for free practice without Adventure rewards.
- The prize counter trades tickets for the Moon Shell Pin and Pier Lantern Charm. Each can be redeemed once and appears in the Bag. The round fee, tickets and prizes persist with Adventure. Quest progress and the Beach Continue point are preserved.
- Back returns to the cabinet. Each finished round offers a fresh round with the same entry rules.
- The shared exploration HUD, click-to-walk and Luma apply inside the arcade. The façade, walls and cabinets share the room's solid traversal layout.

## Qualification and sequencing

The arcade builds on the accepted WP06A walkable scene, HUD and companion contracts. The World stream owns the shared registry edits and will integrate WP06A before rechecking the WP06B diff against main. Review the cabinet labels, retry, return and pier exit on a tablet before qualifying this package. The disposable direct preview must use separate save keys.

Checks cover cabinet and counter geometry, Just Games isolation, both paid cabinets, low balance, resuming without a second charge, idempotent ticket awards, a single prize debit, rejected writes, reload, safe Continue and the pier return with Luma. Review the gameplay and sparkle cost on a tablet before continuing with additional cabinets.
