---
id: VALLEY-WP07A
title: Crystalarium C24 extended play and completion
status: in_progress
autonomy: amber
depends_on: [EH1B, R6.5-WP19H6.9C17, ENG-WP4]
parallel_safe: false
human_gate: native first-player and extended play, owner approval before H6.9D qualification
mini_game_platform_impact: changed - crystalarium
test_impact_stage: reviewed
test_impact_scope: This integration adds the reviewed audit plan only; Crystalarium runtime is unchanged. Review the actual World-branch implementation and test impact anew before H6.9D.
---

# VALLEY-WP07A · Crystalarium completion

Started 24 December 2026, owner-directed after the Everhorn address move. The
read-only audit can start on the released build while EH1B technical
qualification finishes; product implementation stays on a separate World
branch and must be refreshed against the qualified integration.

## Scope and baseline

- Canonical C24/H6.9D contract: [approved illustrated roadmap](R6.5-WP19H6.9C17-C24-CRYSTALARIUM-ILLUSTRATED-REDESIGN-ROADMAP.md#c24--extended-play-release-hardening-and-h69d-hand-off) and [issue #355](https://github.com/tametheboardgame/unicorn-valley/issues/355). C17–C23C shipped; do not rebuild the art, storage, guide, potion, 42-socket board or rules.
- Baseline main `57750c18038b23db245ec0029324a0b81ddbc375`, [all six browser shards and Merge Gate green](https://github.com/tametheboardgame/unicorn-valley/actions/runs/51577098835). This is not extended device-play acceptance.
- Existing closed/unmerged [PR #357](https://github.com/tametheboardgame/unicorn-valley/pull/357) contained a visible Brook Wash confirmation repair. It is **not** integrated: current `CrystalariumIllustratedView.ts` always labels the action Brook Wash; the portrait view already uses `view.washArmed` to display Confirm wash. The controller still uses two taps and one-drop refund. Reproduce on current main, adapt the previously reviewed bounded correction, and strengthen the existing C20 regression now in `tests/play/mg-wp3-resonance-garden.spec.ts` (the suite was split during ENG-WP4). Do not resurrect the obsolete branch or cherry-pick unrelated changes.
- Canonical paths: `src/game/minigames/crystalarium/**`, existing game ID
  `crystalarium` and standard session/launcher. Both
  `h6.9c-crystalarium-full-game.spec.ts` and
  `mg-wp3-resonance-garden.spec.ts` are the current browser baseline. Separate normal Adventure, Just Games sandbox and non-saving visual previews.

## Ordered acceptance

1. Reproduce Brook Wash on released main; visible and spoken confirmation, cancel,
   confirm, one saved removal and one refund; no repeat refund or change to rule economy.
2. Re-run the existing unit and selected browser contracts. Fresh touchscreen Just
   Games, complete the first three orders from ordinary controls, reload mid-drag,
   reopen and resume. Check the current split suite for gaps; seeded tests are
   reported separately from genuine fresh starts.
3. Advanced replay with a disposable save: full board/storage, depleted/refill,
   competing orders, advanced wells, Harmony, Polish, Brook Wash, migration,
   pattern 50 and continued free play. Verify save versions and control recovery.
4. Verify the Adventure Grotto altar and Brook nursery entries and safe return,
   plus bidirectional isolation from the Just Games sandbox. No new game mode,
   artwork redesign, world expansion or reward rebalance.
5. Physical tablet: first five minutes unaided, ~15 minutes/three orders,
   ~45-minute advanced session; record orientation, help needed, outcomes and
   recovery; time windows guide observation, never impose a timer. Obtain
   David's approval of any repaired UI. Do not claim automated scenarios are
   child playtest evidence. H6.9D full exact-head qualification and separate
   merge/deploy approval follow.
6. Hand off to WP07B; reuse coverage rather than duplicate the Crystalarium review.

Pending next: reproduce the Brook Wash label defect on the current build and
record local tests before changing canonical UI. Physical tablet acceptance
remains open.
