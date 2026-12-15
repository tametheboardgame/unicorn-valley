---
id: EF1-PLAYTEST-FIXES
title: Eleanor playtest fixes
status: complete
autonomy: green
depends_on: []
parallel_safe: true
human_gate: none
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: World arrivals, exit prompts, vending input and player-facing Shimmer amounts
---

# EF1 · Playtest fixes

World stream · [#407](https://github.com/tametheboardgame/unicorn-valley/pull/407) · [Observations #393](https://github.com/tametheboardgame/unicorn-valley/issues/393) · [Roadmap #406](https://github.com/tametheboardgame/unicorn-valley/pull/406)

Based on #405 at `bce758ec59a7e74267af8fa51c65318391e2839c`. Review this preview before integration. Keep shared state and the existing gameplay release gates under integration ownership.

## Changes and checks

1. **First movement.** No additional physics change. The production build passed Chromium Continue displacement at 30 Hz and the phone and tablet touch walking and Gallop profiles. These are emulations. Compare immediate and sustained walking on a real tablet after a cold load and Continue.
2. **Beach arrival.** Use the shared Beach spawn setter on Arcade exit. A retained Phaser scene payload could otherwise override the next gateway selection. The browser regression leaves the Arcade and makes two Woods round trips without reloading.
3. **Cottage.** Owner review on 15 December accepted the other EF1 changes but requested arrival immediately inside the doorway, with Go outside already offered. Enter at (750, 945), ten units inside the door anchor and within the existing 80-unit exit interaction radius. Exit remains an explicit action, not automatic. Preserve saved/editor-return positions, furniture reachability and decorating. The map and existing cottage browser contract now check this arrival; David visually confirmed the corrected threshold position on 15 December and authorised merge and deployment; final exact-head qualification subsequently passed.
4. **Vending layout.** Put the code and price above the product name and reserve a full line for it. The browser check compares the doughnut and code bounds. Inspect tablet portrait and landscape.
5. **Vending payments.** The existing service deducts tickets. Keep the original prices, show the amount spent and ignore repeated dispatch of the same keyboard event. Distinct presses of the same digit must work. Exercise a jam, recovery, 7 to 4 to 0 tickets, 12 unchanged Shimmers and an unaffordable purchase.
6. **Woods Cup.** Keep the board reachable from its approach while separating its radius from the exit. Test Return to Woods 85 units inside the door as well as the Cup board itself.
7. **Currency.** Use formatShimmers for pricing, balances, shortfalls and rewards. The normal unit suite checks source patterns and positive and negative fixtures. Keep ticket balances, trail counts, sparkle effects and save identifiers separate. Check the short labels on shop buttons in both orientations.

## Release review

Pre-correction local checks included the production build, performance budget, static smoke, architecture checks and 1,093 unit tests. Keep final CI, exact-head deployment smoke and human playtest acceptance separate. No schema migration or economy rebalance. Revert the EF1 change set together if a regression is found. EF2.1 (black coat) follows EF1 qualified release. The post-correction draft run 49499231361 failed only on formatting of the cottage unit test; apply its emitted formatter patch unchanged. AGENTS.md and TESTING.md operating rules remain applicable without amendment.


Qualification 49517090440 exposed a doorway/Decorate interaction: enabling Decorate or returning from an editor at the accepted threshold opened the finish prompt immediately. Initialise its existing latch to the current doorway state; walking away and returning still opens the confirmation. Preserve the accepted arrival and exit interaction. The existing Decorate journey now explicitly checks that activating Decorate at arrival does not show the confirmation. Qualification also reported Arcade arrival displacement, a vending timeout and a race touch Back timeout; these were resolved in the qualified candidate or passed unchanged on the final run. Main qualification 49516970542 passed.

Run 49534987535: vending and furniture variants passed. Four cottage contracts, the Beach arrival check and two race contracts failed. Refine the Decorate latch to use the authored sprite centre plus half the collision height (not a physics-body position that may be unsynchronised during creation); retain the hysteresis band on initial activation and editor return. Sample the first active Beach frame in-browser while crossing from Woods, keeping the original 100-unit distance and exact y assertions. The two race failures are not resolved by this change; investigate the repeated trail Back control separately from the one-off Nova tutorial timeout. The final candidate subsequently qualified.

Run 49542266606 stopped at the formatter before browser execution; apply its exact emitted patch. The trail multi-touch failure twice occurred during Back actionability after the timed run could transition to its results controls. Add a separate immediate in-race Back tap contract and use the shared accessible Back to Home action in the long multi-touch journey, keeping all input, release and exit assertions. Do not alter racing clocks or gameplay. Nova's journey passed unchanged in final candidate CI and after a bounded main smoke retry; timing remains a CI-health follow-up. No targeted local browser execution is available in this environment (GitHub DNS unavailable and no local checkout); use the established hosted qualification.

## Verified release closeout · 15 December 2026

- Accepted preview head `aa7b31d0c1ba0a6a905601ef7f494ed8a1df8515`: [full CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49543087804) and [immutable smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49543088010) passed.
- [#407](https://github.com/tametheboardgame/unicorn-valley/pull/407) merged at `11061a576d3ec03fbf434bfc5756e0f0503b28d6`; [production smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49556025702) passed startup, save, reload and Continue.
- [Main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/49556025911) passed on attempt 2 (Nova Picnic Hill smoke timeout on attempt 1; all six shards passed). No test bypass or timing relaxation. Track repeat failures in [#320](https://github.com/tametheboardgame/unicorn-valley/issues/320#issuecomment-7739398912).
- Owner visual approval and technical qualification recorded. Physical-tablet movement, route replay and wider WP19I/WP18H/WP17 readiness remain open; no claim of fresh hardware testing.
- Next: [EF2.1](EF2.1-BLACK-COAT.md). AGENTS.md and TESTING.md reviewed; existing rules remain sufficient.
