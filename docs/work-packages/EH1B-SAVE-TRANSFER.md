---
id: EH1B
title: Everhorn address move and save recovery
status: in_progress
autonomy: amber
depends_on: [EH1A]
parallel_safe: false
human_gate: destination confirmation before cutover
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Settings transfer, cross-origin round trip, rejected files and recovery
---

# EH1B · Moving Everhorn

EH1A shipped in [#427](https://github.com/tametheboardgame/unicorn-valley/pull/427) at 637f55ae after [full qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51327047307). [Production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51333900909) passed. [Post-merge CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51333901014) passed.

David prefers everhorn.pages.dev if Cloudflare can assign it. Keep unicorn-valley.pages.dev playable for recovery. Do not put a save in a URL.

## Preview and recovery

1. Open Settings on the title screen, then Display & World and Transfer adventure. Close other tabs running the game. Download the JSON file and keep it private. No upload or automatic synchronisation occurs.
2. On a separate origin choose the file in the same menu. Compare both names, dates and locations. Cancel should make no changes. Confirm to import into an empty slot or explicitly replace the existing adventure. The game reloads after a verified checkpoint.
3. Check Continue, companions, Shimmers, inventory, weather, Story House and Just Games unlocks. The adventure includes story reading progress and activity records. Audio and accessibility settings use their own normalised entries. Browser permissions and fullscreen state stay local.
4. To undo replacement, download the previous adventure in the same menu and import it. Only the last replacement is retained, so keep an independent download. If settings cannot be written after the checkpoint, check them manually after reload.

## Qualification and release gate

- Unit coverage includes storage failures, future versions, changed destinations and rollback. The Settings browser test downloads on 127.0.0.1 and imports on localhost with cancellation and reload.
- Pending human rehearsal on independent Pages origins, including touch, checking the above progress and any separately stored side-mode records.
- Verify the precise assigned hostname, preview guards, HTTPS, deep links, bookmarks and shortcuts. Keep the original site and its save recovery path available. Switch public links only after acceptance and production checks.

## Transfer release review, 23 December 2026

David authorised merging and deploying the transfer feature after green qualification. The URL switch remains separate. [Draft CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51344526321) passed all 1,231 unit tests, the cross-origin download, cancel, import and reload scenario, whole-game smoke, performance and cross-browser checks. The Settings layout test still expected three world rows. It now checks the fourth row with the same bounds, exact ordering, fixed Done position and no-scroll assertions. No runtime change for this correction. Require fresh full CI and the live Merge Gate before release.
