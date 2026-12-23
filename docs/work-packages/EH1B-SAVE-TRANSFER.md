---
id: EH1B
title: Everhorn address move and save recovery
status: in_progress
autonomy: amber
depends_on: [EH1A]
parallel_safe: false
human_gate: destination confirmation before cutover
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Source read without repairs, save file round trip and rejection of incompatible files
---

# EH1B · Moving Everhorn

EH1A shipped in [#427](https://github.com/tametheboardgame/unicorn-valley/pull/427) at 637f55ae after [full qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51327047307). [Production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51333900909) passed. [Post-merge CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51333901014) runs separately.

David prefers everhorn.pages.dev if Cloudflare can assign it. Keep unicorn-valley.pages.dev playable for recovery. Do not put a save in a URL.

1. This first draft exports the current reconciled Adventure to a versioned JSON string and checks the file using the existing save validator. No game UI, persistent writes, automatic redirects or Cloudflare changes.
2. Inventory separately stored preferences and side modes. Add local download, file selection and a preview of the destination and imported adventure. Confirm before replacing an existing adventure. Back up the destination and verify the restored checkpoint after reload.
3. Rehearse on distinct origins. Check progress, companions, inventory, Shimmers, Story House, settings and Just Games. Include corrupt files, interrupted writes and rollback.
4. Verify the precise assigned hostname, preview guards, HTTPS, deep links, bookmarks and shortcuts. Keep the original site and its save recovery path available. Switch public links only after acceptance and production checks.
