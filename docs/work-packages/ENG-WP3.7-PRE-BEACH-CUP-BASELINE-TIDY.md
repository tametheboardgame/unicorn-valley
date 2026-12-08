---
id: ENG-WP3.7
title: Pre-Beach Cup baseline tidy-up
status: in_progress
autonomy: green
depends_on: [R6.5-WP19-STARLIGHT-BEACH-FINAL-PASS]
parallel_safe: false
human_gate: none
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Preserve the complete Nova/Sunrise regression and all source-bound browser identities; validate existing shared UI chunk boundaries and fixed startup budgets
---

# Pre-Beach Cup baseline tidy-up

Owner approved a small engineering and documentation pass on 8 December 2026 after Beach #368 released. No new gameplay, expansion, global timeout change, test removal, runner-count experiment or broad architecture redesign. Complete the integration checkpoint before substantive RACE-WP3.2 work.

## Evidence and bounded changes

- Main is 1f934a3da0d142cbdf7ca1b4699625d0133fdce6. Exact-head release CI 48082152736 and immutable smoke 48091826407 passed. The final reconciliation recorded 494/494 browser identities across 112 specs, 491 expected, three established skips, zero unexpected or flaky.
- CI health artifact 16181195322: 182 unit specs, 82 historical unowned browser specs, 20 unowned unit specs, nine slow specs, seven slowing trends, no errors. Crystalarium's 108 cases occupy a single file at 1646.9s; the next longest file is 475.6s. Static-six maximum actual test workload 1803s. Shadow whole-file plans for six, eight, ten and twelve runners all predict the same 1663s longest workload, with 123/126/129/132 approximate runner-minutes respectively (model only, not billed or measured wall time). Five historical reports were not comparable for shadow replay. Keep static six; defer independent Crystalarium fixture/partition design and historical ownership debt to their respective packages. No scheduler activation.
- Main smoke 48096683768 failed only the Nova/Sunrise journey (14 others passed). Trace artifact 16185551017: initial gate/quest/launch roughly 20s; tutorial real race wait 24.6s; hand-in/start around 12s; Sunrise real race wait 27.0s and returned finished just after the 90s composite step deadline; the persisted best-time and no-Petal-result assertions completed just beyond that deadline. Retain one fresh-save journey and all locks, visible labels, keyboard races, result/save/return/Continue assertions. Replace two sequential interaction-label observations with a single coherent snapshot. Independently bound setup (30s), tutorial (45s), hand-in/launch (25s), Sunrise (45s), return (15s) and reload (25s). Combined actual-race allowance remains 90s; per-journey cap 190s including fixture overhead. This is not a global timeout or a change to racing speed.
- Performance report 16178330006: 572772 / 573440 startup gzip bytes (668 bytes headroom); 112 / 112 chunks; no duplicate groups or eager diagnostics. ConceptUi, UiGlossPlate and uiTheme are already initial-graph UI helpers (1407, 422 and 578 gzip bytes). Group only those three, preserving lazy scene boundaries and all unchanged numerical budgets. Measure actual emitted graph in hosted build; no claimed saving before verification.
- The integration checkpoint owns current project state, roadmap and all completion evidence. The 30 November racing-priority documentation PR #356 has been superseded by UV-D032; its baseline inventory, 65 unit/17 Chromium results and original handoff are preserved in RACE-WP0, and its historical sequencing is explicitly recorded in DECISIONS/roadmap. No unique implementation is discarded.

## Qualification and stop point

Keep exact-head protected full CI, all six Chromium shards, compatibility, immutable deployment smoke for the changed build and merge qualification. Record measured performance and the actual integration SHA at close-out. Local Git DNS remains unavailable; hosted validation is required. The next World package is RACE-WP3.2, with physical tablet replay and the wider progression audit still open.
