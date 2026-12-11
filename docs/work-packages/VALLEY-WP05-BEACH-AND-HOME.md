---
id: VALLEY-WP05
title: Starlight Beach and the Cottage ending
status: complete
autonomy: amber
depends_on: [VALLEY-WP01, VALLEY-WP02, VALLEY-WP03, VALLEY-WP04]
parallel_safe: false
human_gate: integrated_player_journey
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Coral and Lumi handoff, persistent Cottage ending and Wonderbook progress with Luma at home
---

# Starlight Beach and the Cottage ending

**Release verified.** [PR #383](https://github.com/tametheboardgame/unicorn-valley/pull/383) merged on 11 December 2026 at `a7be073ff9d578fbc7d8e18a58a7bf464a42e986`. [Post-merge main CI #48805016502](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48805016502) passed on that SHA, including all six Chromium shards, cross-browser compatibility and the Merge Gate. [Cloudflare Pages](https://9020a552.unicorn-valley.pages.dev/) deployed the same SHA and the [automatic production smoke #48805016576](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48805016576) passed startup, save, reload and Continue.

The Wonderbook's Goals section now follows The Valley Lights from Pip and the egg through the Nook, Grotto, Grove, Coral and Lumi’s lantern story, then back home. It reads earned landmarks and the existing Beach quest steps, including out-of-order visits. Pip waits at an existing story display in the Cottage to mark the end of the chapter. The lantern stays lit once the conversation completes and the Wonderbook marks the story complete. Luma can be following or at home, and completion adds no duplicate Beach reward.

The ending is included with WP00–WP05T in the [joined release](https://github.com/tametheboardgame/unicorn-valley/pull/383). The browser contracts cover the Beach and Starwell quest, a Cottage ending with Luma at home and the completed Wonderbook after a reload. WP08 and WP18H cover the uninterrupted first-time journey and physical tablet acceptance.
