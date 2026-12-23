---
id: EH1
title: Everhorn identity and address move
status: planned
autonomy: amber
depends_on: [EF3.4D]
parallel_safe: false
human_gate: visual review and domain choice
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Sequencing and initial source inventory only. Each implementation PR needs its own runtime and save checks.
---

# EH1 · Everhorn before Crystalarium

David requested this sequence on 23 December 2026. [UV-D034](../../DECISIONS.md#uv-d034---everhorn-game-and-world-naming) governs the names. Complete EH1A at the current address, then EH1B, then VALLEY-WP07A. This plan changes no live assets or DNS.

## EH1A · Rebrand at the current address

Everhorn is the game and world. Unicorn Valley is its first province. Sunbeam Village, Rainbow Meadow, Crystal Brook, Whispering Woods, Starlight Beach and the planned Candylane are areas in Unicorn Valley. An interior belongs to its parent area. Keep local names such as Champion of the Valley.

- Define the hierarchy once in shared game content. Resolve existing location IDs to area, province and world without changing saves. Use it for Continue, travel, map and Wonderbook. Show the relationship on first arrival and the map without putting three labels on every screen. Example for Continue: “Starlight Beach, Unicorn Valley”.
- First preview the supplied returning-player screen with an Everhorn wordmark. Preserve the cottage landscape, unicorn, menu layout and clear Continue button. Review the ribbon text separately. Show a new player, a returning save and portrait mode before propagating the art.
- Maintain a list by file, screen, context, decision (change, retain or technical) and verification evidence. Search spelling, spacing, case and slug variants, including Candyland and Candy Land. Inspect rendered images, atlases, signs, thumbnails, book covers, credits and cutscenes visually. Text search alone misses lettering. Review dialogue in context, including Pip, tutorials, quests, transport and celebrations.
- Check loading and errors, settings, save messages, browser and install metadata, accessible names, public copy, Story House and Just Games. Retain geographical references. Preserve repository, save keys, IDs, links and hostnames. Coordinate changes to shared assets with other streams.
- Compare cold load, New Game, save, reload and Continue from an old save on desktop and tablet in both orientations and on a portrait phone. Check layout, focus, accessible text and stale cached artwork. Test area resolution including interiors, deep links and both side modes. Record reviewed exceptions, screenshots and CI evidence before releasing on the existing URL.

### Initial findings at a0a7e63e

- `index.html` has the old title, description and game label. Preserve the technical build marker.
- `src/game/scenes/PreloadScene.ts` draws the loading name and loads `public/assets/title/unicorn-valley-logo.webp`. The supplied screenshot shows the lettering and ribbon.
- `src/game/scenes/TitleScene.ts` has a first-visit welcome. `src/game/ui/TitlePortraitControlsManager.ts` separately references the artwork, menu label, alt text, tagline and welcome. Verify both paths.
- These are starting points. The dialogue and artwork inventory remains open.

## EH1B · Move the URL after visual acceptance

1. Confirm the destination with David and inspect Cloudflare routing, preview aliases, build checks and deep links. Keep the old host playable. Check the preview hostname condition in `src/game/save/browserSaveService.ts` without enabling preview behaviour on production.
2. `src/game/save/SaveRepository.ts` uses localStorage. A new origin cannot read the old origin’s saves automatically. Before redirecting, provide and rehearse a validated export and import or equivalent transfer. Preserve the original, handle corrupt data and existing destination saves, and require confirmation before replacement. Never put a save in a URL.
3. Test a real browser transfer between distinct origins. Compare progress, companions, inventory, Shimmers, settings and side-mode records. Verify Continue after reload and recovery after interrupted transfer. Keep an old-host recovery route accessible.
4. After destination approval and transfer rehearsal, verify HTTPS, bookmarks, paths, query strings, fragments, installed shortcuts and production smoke. Update public links. If checks fail, restore routing and keep both save copies recoverable. Record both release SHAs and smoke results before WP07A.
