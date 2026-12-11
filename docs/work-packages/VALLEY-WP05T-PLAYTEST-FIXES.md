---
id: VALLEY-WP05T
title: Valley Lights playtest fixes
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP05]
parallel_safe: false
human_gate: integrated_player_journey
mini_game_platform_impact: changed - crystalarium
---

# Valley Lights playtest fixes

The 11 December playtest found inconsistent notification surfaces, an unclear Hollow Tree sequence, walkable Nook scenery and a hard-to-find Pip in Sunbeam. The joined preview uses `NotificationTheme.ts` as the palette and surface owner for contextual hints, world guidance and reactions, rewards, Wonderbook discoveries and quest completions. The tablet DOM hint reads the same palette as its canvas counterpart. Use the matching notification kind for new messages so a palette change applies at every call site.

The Hollow Tree entrance is drawn into the trunk and opens when the bridge clue is found. The Nook floor, shelf and table collision match the room artwork. The Wonderbook and Nook exit repeat the next step. Pip stands beside the Sunbeam entrance path with a nameplate and uses saved egg and song progress to give the relevant instruction.

This is a playtest checkpoint on the joined preview.

## Crystal Grotto and egg follow-up

The musical arch launches the normal Crystalarium adventure board. The first saved offering opens the arch and carries across to the nursery and the altar. Earlier adventure offerings count and Just Games stays isolated. The stable scene, variant and quest IDs, as well as legacy access evidence, are preserved.

Echo moves inside when the arch opens. The three crystals have numbered markers, and a gold ring and short instruction point to the next note. The last note completes the song and tells the player to check the Cottage nest. The Crystal Brook entrance sits in a split cliff between two cascades. Its bronze staff shows the sealed state and gives way to a lit passage after the offering. Inside, quartz columns and an overhead shaft of light frame a natural pool. The numbered crystals sit on the surrounding banks, and the separate Crystalarium game opens from a stone merging table. The table has the same seven-by-six socket grid, gold rim and coloured wells as the game. Its footprint blocks movement, and tapping the table takes the player to the near edge to play.

Pip's story placements share the core NPC presence resolver. The Sunbeam conversation reads the latest milestone when the player talks. The Cottage nest uses the shared notification style and reflects the current story step without progressing through earlier prompts. Finding the Nook light and completing Echo's song allows the player to hatch Luma on their first return. Existing hatch-ready and hatched saves still work. The hatch reveal fits inside the game viewport and uses the shared confirmation button.

## Luma on the trail

Luma's travelling sprite is smaller and follows with more room. Luma faces the direction she is travelling and looks towards the unicorn when she stops. A short turn lets the unicorn face Luma without making her cross behind them. The Talk action in the field shows Luma’s painted portrait, her “Lum… Luma!” greeting and the choice to keep exploring or send her home. The saved preference places her in a cushioned nest at the foot of the bed in Moonflower Cottage. At the nest the player can leave Luma at home or invite her back with Come with me. The optional Hollow Tree clue has its own interaction.

## Race and tablet tidy-up

The side-on Cup tracks extend behind Nova's lane and beyond the front lane. Ground shadows follow the racers' lanes throughout each land race. The game suppresses browser long-press menus across the play area and menus, while keeping text editing available in the name field. Surfing registers Trick on touch-down and briefly buffers an early tap during take-off. A trick still needs air and a completed landing to earn a boost.
