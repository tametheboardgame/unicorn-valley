---
id: EH1B
title: Everhorn address move and save recovery
status: in_progress
autonomy: amber
depends_on: [EH1A]
parallel_safe: false
human_gate: native tablet save-transfer acceptance before old-host retirement
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Settings transfer, cross-origin round trip, rejected files and recovery
---

# EH1B · Moving Everhorn

EH1A shipped in [#427](https://github.com/tametheboardgame/unicorn-valley/pull/427) at 637f55ae after [full qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51327047307). [Production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51333900909) passed. [Post-merge CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51333901014) passed.

David confirmed the assigned destination [everhorn.pages.dev](https://everhorn.pages.dev/) on 24 December. Keep [unicorn-valley.pages.dev](https://unicorn-valley.pages.dev/) playable for recovery. Do not put a save in a URL.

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

## Transfer live, address unchanged · 23 December 2026

[PR #428](https://github.com/tametheboardgame/unicorn-valley/pull/428) merged into main as `fe8c8c16fb80eac804d041a271a6acef4134df83`. Head `f9d428eca4bc3a17dbb5399dc76d1e521610e505` included `637f55ae8d8cbe84ca64480e8ffe77cbe83f40da`. [Full CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51354633540) passed all six Chromium shards, reconciliation, compatibility and the live Merge Gate. [PR smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51354633286) passed.

[Production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51362849356/job/158687409676) resolved Cloudflare check 158687856921 to [the immutable main build](https://0d122ec6.unicorn-valley.pages.dev/) and passed startup, save, reload and Continue. The [public game](https://unicorn-valley.pages.dev/) rendered Everhorn and opened Transfer adventure. [Main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51362849713) passed on attempt 2 after the targeted retry of the failed browser shard. The transfer test passed in 32.9 seconds; all six shards, compatibility and Merge Gate passed. No runtime change was needed. The move still needs independent rehearsal, confirmed assignment and David's acceptance.

### Before attaching another project

- Keep the existing project, production branch, URLs and storage keys intact. Check the proposed name in Cloudflare without saving changes. Record the exact assigned hostname once authorised. A DNS miss does not establish availability. Stop for a decision if Cloudflare offers a suffix. Avoid reserving the name by [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) as that project cannot later switch to Git integration.
- [Cloudflare's multi-project example](https://developers.cloudflare.com/pages/configuration/monorepos/#github-check-runs-and-gitlab-commit-statuses) shows project-qualified check names. Both the API query and the in-memory filter in `scripts/verification/resolveDeploymentSmoke.mjs` require exactly `Cloudflare Pages`. A qualified name could disappear from the inventory. If both checks use the generic name, the highest ID wins before hostname validation. With two synthetic successful checks on the merged SHA, a newer Everhorn URL was rejected and reversing their order verified only the old project. The four existing resolver tests passed before the correction below.
- Before connecting a second Git project, qualify project-specific selection on the original project. Fetch a complete inventory, retain the trusted app and exact SHA, distinguish projects before ordering retries, and require the latest success per enabled project. Match the summary commit and the exact immutable HTTPS host for that project. Fail closed on ambiguous, missing, pending or failed evidence. Test both orders, renamed checks, a failed retry over older success, a manual URL from the wrong project and mutable aliases. Keep the current single-project gate until this passes. Capture separate check IDs, URLs, SHAs and smoke artefacts per project in `.github/workflows/deployment-smoke.yml`. Verify required GitHub check names before switching.
- `src/game/save/browserSaveService.ts` gates temporary saves, `src/game/scenes/BootScene.ts` gates arcade practice and `src/game/testing/BrowserDiagnostics.ts` gates scripted visits. Their leading-dot suffix excludes the production apex. Keep new-host fixtures disabled pending verified ownership. Test both production roots, unrelated Pages projects and lookalike domains with diagnostics enabled. None should activate those fixtures. Test authorised previews separately. Do not generalise to all of pages.dev.

### Rehearsal and rollback

1. In an isolated browser profile, use the immutable main build above as the source and [the qualified PR build](https://28b45a93.unicorn-valley.pages.dev/) as a second origin. Use disposable adventures with different names. No diagnostic parameters. Follow the recovery steps above, including cancel, replacement and restoration. Confirm the source still Continues after a hard reload. Never attach exports to GitHub.
2. After project selection is qualified and provisioning approved, use the [existing build settings](../10-CLOUDFLARE-PAGES-DEPLOYMENT.md#cloudflare-pages-project-settings). Match both projects to the same authorised main SHA. Repeat on the assigned HTTPS origin with touch and desktop, including an empty destination. Record the exact origins, device, commit, test results and acceptance. Check paths, query strings, fragments and installed shortcuts. The expected page title is now Everhorn.
3. On any discrepancy, stop promotion. Keep the original playable and preserve downloads from both origins. If progress has diverged, compare before choosing which copy to restore. There is no automatic merge. Leave links, DNS and redirects unchanged through acceptance.

### Project-scoped deployment evidence · 23 December 2026

The resolver now distinguishes generic and project-qualified Cloudflare checks using the check name, immutable preview host and trusted Cloudflare dashboard details. It selects the newest retry for the requested project, rejects contradictory project identity, and does not allow an unidentified pending check to be bypassed by older successful evidence. It reads the complete paginated exact-SHA inventory and records the project with the immutable URL, SHA and check ID. Synthetic tests cover both check orders, renamed checks, pending and failed retries, conflicting identities, wrong projects and non-immutable URLs (eight resolver tests passed locally). Automatic qualification still targets `unicorn-valley`; manual qualification accepts a confirmed Pages project name. The new project has not been assigned, and its runtime diagnostic fixtures remain disabled. Do not dispatch a new-project diagnostic smoke until ownership is confirmed and the preview-only guards are specifically audited and qualified. Full exact-head CI and the original project's immutable deployment smoke are pending on this PR. No public URL, production fixture guard, real save or Cloudflare setting has been changed. Human two-origin and native touch acceptance and actual destination confirmation remain outstanding.

### Post-merge Bag keyboard regression · 24 December 2026

[#429](https://github.com/tametheboardgame/unicorn-valley/pull/429) merged as `da0a6d5d74129cd7294dde102cbc01c2e0bfd3a9` after exact-head qualification. [The main deployment smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51550867497) passed. [Main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51550867536) failed in shard 5 only: after saving Moon's accessory, the profile dialog was closed and its entry had focus, but Escape did not dismiss the Bag. The trace shows the entry still present. The new test reproduces that failure on the merged baseline by delivering both Escape edges before the next game frame. Phaser's key-up clears its JustDown flag, so polling alone can miss a quick press.

The Inventory scene now latches the existing Phaser Escape keydown event and consumes it once in its usual update/close path. It does not dismiss the Bag while the native profile dialog is open, and the latch/listener are cleared at scene shutdown. Existing pointer, animation, Map, persistence and profile controls are retained. The additive regression checks a same-frame press, return to the meadow, reopening without a stale press and ordinary keyboard closure. Retain the original accessory, cancellation, reload, Map, food and creator tests; no timeout or test expectation has been weakened. The address change remains separate from this remediation; keep the existing hostname and saves intact.

Local validation: the focused same-frame regression failed on the unmodified runtime with the entry still present and passed after the fix. Four of five Bag/Map/creator browser tests and all 16 targeted unit tests passed, as did the production build, changed-file formatting and lint. The existing accessory test stopped earlier than the original CI failure because the local headless browser did not change the text field on Playwright fill. A standalone plain HTML input reproduced this environment limitation; retrying the unchanged accessory test gave the same result. Retain its exact assertions and require normal hosted CI to exercise the full confirmation, Escape, reload and race path before merge.


## Assigned destination and verified desktop migration · 24 December 2026

[#430](https://github.com/tametheboardgame/unicorn-valley/pull/430) merged as `57750c18038b23db245ec0029324a0b81ddbc375`. [Exact-head qualification](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51570485093), [candidate smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51570484965) and [main immutable smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51577098941) passed. [Main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51577098835), attempt 2, passed all six Chromium shards, compatibility and Merge Gate after the bounded retry of the hybrid-touch race diagnostics check. Both Bag regressions passed; no test was weakened.

David created the Git-connected Everhorn project and confirmed its address at 12:16 GMT. Both Cloudflare checks are for the same main SHA: old project check 159409961933 ([immutable build](https://e32f66e0.unicorn-valley.pages.dev/)), new project check 159429453897 ([immutable build](https://69a6c44d.everhorn.pages.dev/)). Both HTTPS roots and both immutable URLs returned identical HTML SHA-256 `8a074e045f5f5c8faf3126075838476185264e26f40c846c2805705a3de693ef` and entry `index-BthGs6CQ.js`.

- Two-origin preview rehearsal: disposable source Comet and destination Pebble, cancel, replacement, previous-file download/restoration and reduced-motion preference transfer.
- Actual production origins, ordinary desktop cloud Chromium: created a disposable Migration Test adventure on the old root, muted and enabled reduced motion, downloaded the adventure, imported into an empty new-root slot. Continue after reload retained the name, appearance, Moonflower Glade, mute and reduced-motion; another reload and old-root Continue both succeeded. No real family save or native tablet was accessed.
- Keep both deployments and save keys. Download `everhorn-adventure.json` on the tablet; import it using the new title's Transfer adventure chooser. If a different destination save exists, download `everhorn-previous.json` first or cancel. Check companion, inventory, quests, medals, separately stored activity/reading progress and preferences before retaining the new shortcut. The physical device check remains open and is not a precondition to the read-only WP07A baseline audit.

### Technical handoff candidate

Automatic immutable smoke keeps its existing workflow/check name and selects the exact `everhorn` project; manual dispatch allows the original `unicorn-valley` project explicitly. A shared preview-host predicate allows only one preview label under either verified project, never either production apex or lookalike/unrelated Pages domains. This replaces the four existing fixture guards in save service, Boot arcade practice, BrowserDiagnostics scripted visits and Grand Final previews; it does not alter existing general diagnostics/deep-link behavior, save schema or gameplay. Test both positive/negative host classes and the existing project-scoped resolver. Require actual candidate CI and immutable smoke before release. Keep the original project live, and do not redirect or retire it.

Local candidate validation: full npm validate passed (1,246 unit tests, static, policy, build, 537.5 KiB initial gzip within 560 KiB, and static smoke), plus eight resolver checks and 15 preview hostname cases. The new deployed scripted-visit regression passed in local Vite development mode; require it to pass on the exact new-project immutable candidate. No change to the existing startup/save/Continue assertions. The former roadmap-only draft #426 overlaps stale integration records; leave its history intact and reconcile after the current integration. Deferred Pond Leap draft #289 overlaps BrowserDiagnostics; this integration owns only the verified-host predicate and the Pond Leap branch must refresh before its eventual qualification.

The next bounded product work is [VALLEY-WP07A](VALLEY-WP07A-CRYSTALARIUM-COMPLETION.md). David authorised the closeout and start of the Crystalarium work on 24 December at 12:38 GMT. Native tablet acceptance stays an explicit open item; never mark it passed on automated or desktop evidence.
