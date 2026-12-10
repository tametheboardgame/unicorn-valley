---
id: VALLEY-WP02
title: Luma companion
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP01]
parallel_safe: false
human_gate: visual_and_player_journey
mini_game_platform_impact: none
---

# Luma companion first playable slice

Luma's painted hatch reveal and follower use the same sprite. A hatched save defaults to following unless the player has selected Stay home. Both Stay home and Come with me are available at the existing Cottage companion corner. The choice uses a single world flag in the existing save schema. A failed write leaves the previous state in effect and offers a retry.

The follower is visual and uses one scene-owned actor. It cannot block or trigger another object's action. It follows through the main story regions and their included interiors and rejoins when returning from other activities. The Glade has a local, optional Hollow Tree clue. Dismissed Luma stays visible at home. The story remains playable without either mode changing quest progress or rewards.

The follower manager loads after the hatch or when an already-hatched save is opened. This keeps companion presentation off the new player's initial load and restores headroom for the new story areas. The combined WP00–WP03 build was within the 560 KiB startup budget at 553.4 KiB.

David approved the painted Luma companion preview and the direction for the subsequent story packages on 10 December 2026. The approval applies to the reviewed motion, scale and Cottage choice. The regression visits the Glade with Luma at home, reloads, then takes her outside again using a hatched save that predates the preference. The existing nest and hatch replay also cover the unhatched route. Broader physical-touch and extended cross-region checks remain in final qualification.
