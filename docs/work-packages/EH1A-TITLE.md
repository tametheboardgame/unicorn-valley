---
id: EH1A
title: Everhorn visual rollout
status: in_progress
autonomy: amber
depends_on: [EF3.4D]
parallel_safe: false
human_gate: visual approval
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Verify desktop and touch branding, old saves, province and area resolution, map, dialogue and locked Candylane access.
---

# EH1A · Everhorn visual rollout

David approved the first [title preview](https://6615160e.unicorn-valley.pages.dev/) on 23 December 2026. [#427](https://github.com/tametheboardgame/unicorn-valley/pull/427) continues [the EH1 plan](https://github.com/tametheboardgame/unicorn-valley/pull/426) on the existing host. Keep EH1B separate.

## Review inventory

- The new 1280 × 415 transparent WebP replaces the old lock-up and ribbon in the canvas and touch menu. The landscape, portrait and existing menu actions stay in place. Check the loading text, browser tab, shell, accessible names and favicon.
- The source inventory in [run 51313107116](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51313107116) covered src, public and tests. Review the brand in Settings, Just Games, Story House, Pip’s welcome, save errors, both race errors, the train and Wonderbook Places. Keep local treasures, the Valley Lights and Champion of the Valley geographical.
- Reviewed the 31 distinct cover paths from the Story House manifests and the title scenery. Two books had visible illustration captions to update. Leave source provenance, author credits, rights records, archived design studies and technical names intact. This is not an OCR review of every frame.
- Resolve saved locations through the existing Continue destinations. Check Moonflower Cottage, the salon in Rainbow Meadow, the workshop in Crystal Brook, the arcade and the championship rooms. The map shows the world, current area and province. Candylane remains a locked Sunbeam Village gate. Do not change the save schema, keys, routes or unlocks.
- Review a fresh player and a returning player in landscape and portrait. Check logo and menu spacing, map panning, the Places count and the gate message. Record full qualification and production evidence separately after acceptance.

## Visual acceptance

David approved the [wider preview](https://12b8e022.unicorn-valley.pages.dev/) at 8e1faa62 on 23 December 2026. [Draft checks](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51314026691) passed static validation, build and all 1,224 unit tests. The release requires a fresh full qualification and immutable deployment smoke at the final commit. Record the resulting production checks separately.
