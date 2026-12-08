---
id: ENG-WP3.8
title: Automatic immutable deployment smoke
status: in_progress
autonomy: green
depends_on: [ENG-WP3.7]
parallel_safe: false
human_gate: none
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Exact candidate deployment identity, successful trusted Cloudflare check, bounded resolution, manual fallback and unchanged deployed startup/save/reload/Continue journey
---

# Automatic immutable deployment smoke

Owner explicitly requested automatic smoke after merging and deploying the baseline tidy-up, before Beach Cup development. Keep the existing deployed browser test, six-shard qualification and all numerical budgets unchanged.

## Implementation

- Trigger the existing workflow automatically for same-repository, non-draft PRs targeting main on open/reopen/synchronise/ready-for-review, and for pushes to main. Manual dispatch remains available with the original two inputs. The auto run is independent of CI so it can execute while full qualification runs. Cancel superseded PR smoke, never main/manual smoke.
- Resolve the full PR head SHA (not GitHub's synthetic merge SHA), or exact main push SHA. Poll the official Cloudflare Workers and Pages app's check-run inventory for that SHA, at most 40 times at 15-second intervals. Require the newest successful check, matching summary commit prefix and immutable eight-hex-label Pages URL. Reject branch/production aliases, external URLs, stale/mismatched/failed checks and manual input that disagrees with the authoritative URL. Fail closed on timeout or malformed metadata.
- Read-only checks and contents permissions, no Cloudflare secrets, no pull_request_target, and no persisted checkout credentials. Check the actual candidate checkout SHA before executing the unchanged deployed test. Upload existing test evidence plus candidate.json binding SHA, URL and Cloudflare check ID.
- The current manual fallback on main still requires the two original inputs and validates them against the same successful check. Existing branch protections are not modified; the release process still requires separately verified exact-head smoke.

## Evidence and acceptance

Four dependency-free local resolver tests passed with Node 22.16.0; the exact tested blob identities are 1d3f466a21283bd9aabd7e51a5b7624b36dc679d and 25a3e5629cb1d6d7fa2551a9671299a4939ccbbc. The test fixture is based on the actual successful #354 Cloudflare check output. Direct Git DNS remains unavailable; hosted CI must verify formatter/policy checks and the real workflow. Require a successful automatic run on this PR's immutable preview, full exact-head Merge Gate, then verify the authorised merge and automatic production smoke. Record observed evidence, not assumed success. No new gameplay or additional engineering redesign. RACE-WP3.2 is next.

## First automatic preview qualification

Automatic run 48129126949 resolved exact head 86a1bda1cbb49196abd72f8cedf9cbe7f5986491 from Cloudflare check 147700415875, used immutable preview https://c6b2287f.unicorn-valley.pages.dev/, passed the deployed smoke (23.9 seconds) and uploaded artifact 16198941376. Parallel CI 48129126654 failed only its formatter check; apply its exact reported two-hunk whitespace remediation. Fresh head qualification and automatic smoke are required again. No policy or test changes.
