---
id: VALLEY-WP05T
title: Valley Lights playtest fixes
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP05]
parallel_safe: false
human_gate: integrated_player_journey
mini_game_platform_impact: changed - firefly-lantern
---

# Valley Lights playtest fixes

The 11 December playtest found inconsistent notification surfaces, an unclear Hollow Tree sequence, walkable Nook scenery and a hard-to-find Pip in Sunbeam. The joined preview uses `NotificationTheme.ts` as the palette and surface owner for contextual hints, world guidance and reactions, rewards, Wonderbook discoveries and quest completions. The tablet DOM hint reads the same palette as its canvas counterpart. Use the matching notification kind for new messages so a palette change applies at every call site.

The Hollow Tree entrance is drawn into the trunk and opens when the bridge clue is found. The Nook floor, shelf and table collision match the room artwork. The Wonderbook and Nook exit repeat the next step. Pip stands beside the Sunbeam entrance path with a nameplate and uses saved egg and song progress to give the relevant instruction.

This is a playtest checkpoint on the joined preview. The existing Nova race alignment item remains open for the WP05T race pass.
