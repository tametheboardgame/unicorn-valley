---
id: VALLEY-WP05T
title: Valley Lights playtest fixes
status: complete
autonomy: amber
depends_on: [VALLEY-WP05]
parallel_safe: false
human_gate: integrated_player_journey
mini_game_platform_impact: changed - crystalarium
test_impact_stage: reviewed
test_impact_scope: Full story handoffs, existing saves, Crystalarium opening and table, race grounding and tablet controls
---

# Valley Lights playtest fixes

**Release verified.** [PR #383](https://github.com/tametheboardgame/unicorn-valley/pull/383) merged on 11 December 2026 at `a7be073ff9d578fbc7d8e18a58a7bf464a42e986`. [Post-merge main CI #48805016502](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48805016502) passed on that SHA, including all six Chromium shards, cross-browser compatibility and the Merge Gate. [Cloudflare Pages](https://9020a552.unicorn-valley.pages.dev/) deployed the same SHA and the [automatic production smoke #48805016576](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48805016576) passed startup, save, reload and Continue.

The 11 December playtest found inconsistent notification surfaces, an unclear Hollow Tree sequence, walkable Nook scenery and a hard-to-find Pip in Sunbeam. The joined preview uses `NotificationTheme.ts` as the palette and surface owner for contextual hints, world guidance and reactions, rewards, Wonderbook discoveries and quest completions. The tablet DOM hint reads the same palette as its canvas counterpart. Use the matching notification kind for new messages so a palette change applies at every call site.

The Hollow Tree entrance is drawn into the trunk and opens when the bridge clue is found. The Nook floor, shelf and table collision match the room artwork. The Wonderbook and Nook exit repeat the next step. Pip stands beside the Sunbeam entrance path with a nameplate and uses saved egg and song progress to give the relevant instruction.

David accepted the revised Crystalarium table and asked to close the tidy-up on 11 December 2026. The approved playtest is the basis for the [joined WP00–WP05T release](https://github.com/tametheboardgame/unicorn-valley/pull/383). The release carries the earlier World previews and quest library together.

## Crystal Grotto and egg follow-up

The musical arch launches the normal Crystalarium adventure board. The first saved offering opens the arch and carries across to the nursery and the altar. Earlier adventure offerings count and Just Games stays isolated. The stable scene, variant and quest IDs, as well as legacy access evidence, are preserved.

Echo moves inside when the arch opens. The three crystals have numbered markers, and a gold ring and short instruction point to the next note. The last note completes the song and tells the player to check the Cottage nest. The Crystal Brook entrance sits in a split cliff between two cascades. Its bronze staff shows the sealed state and gives way to a lit passage after the offering. Inside, quartz columns and an overhead shaft of light frame a natural pool. The numbered crystals sit on the surrounding banks, and the separate Crystalarium game opens from a stone merging table. The table has the same seven-by-six socket grid, gold rim and coloured wells as the game. Its footprint blocks movement, and tapping the table takes the player to the near edge to play.

Pip's story placements share the core NPC presence resolver. The Sunbeam conversation reads the latest milestone when the player talks. The Cottage nest uses the shared notification style and reflects the current story step without progressing through earlier prompts. Finding the Nook light and completing Echo's song allows the player to hatch Luma on their first return. Existing hatch-ready and hatched saves still work. The hatch reveal fits inside the game viewport and uses the shared confirmation button.

## Luma on the trail

Luma's travelling sprite is smaller and follows with more room. Luma faces the direction she is travelling and looks towards the unicorn when she stops. A short turn lets the unicorn face Luma without making her cross behind them. The Talk action in the field shows Luma’s painted portrait, her “Lum… Luma!” greeting and the choice to keep exploring or send her home. The saved preference places her in a cushioned nest at the foot of the bed in Moonflower Cottage. At the nest the player can leave Luma at home or invite her back with Come with me. The optional Hollow Tree clue has its own interaction.

## Race and tablet tidy-up

The side-on Cup tracks extend behind Nova's lane and beyond the front lane. Ground shadows follow the racers' lanes throughout each land race. The game suppresses browser long-press menus across the play area and menus, while keeping text editing available in the name field. Surfing registers Trick on touch-down and briefly buffers an early tap during take-off. A trick still needs air and a completed landing to earn a boost.

## Merge qualification

The code and test review covered old and out-of-order saves, the first offering’s Adventure and Just Games boundary, the Nook and Grotto collision shapes, physical table input, persisted Luma choice and the front and rear racing lanes. Both Hollow Tree prompts now use the current story progress when the player revisits after an open Grotto, completed song or hatch.

Review the GitHub checks on the exact PR head for static, unit, build/performance, six Chromium shards, compatibility, whole-game smoke, deployment smoke and the Merge Gate. Physical tablet replay remains with WP18H. The uninterrupted opening-to-ending player check remains part of WP08.

Crystalarium Brook Wash confirmation remains a separate C24 follow-up under [issue #355](https://github.com/tametheboardgame/unicorn-valley/issues/355) and [draft #357](https://github.com/tametheboardgame/unicorn-valley/pull/357). Sequence that draft after the joined story candidate because both edit the same Crystalarium files. The next World delivery is WP06A, with WP06B sequenced under the existing arcade and mini-game dependencies.
