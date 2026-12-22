---
id: EF2-ACCEPTANCE
title: Eleanor feedback block two release review
status: complete
autonomy: green
depends_on: [EF2.8]
parallel_safe: true
human_gate: none
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Release reconciliation and a cross-service returning-player test. No runtime changes.
---

# EF2 acceptance review

Reviewed 20 December 2026 against main at `42530504`. All eight EF2 delivery PRs were accepted and merged. The last gameplay change was [the summoned Bag](EF2.8-SUMMONED-BAG.md) at `582d77c4`. The subsequent [naming plan](https://github.com/tametheboardgame/unicorn-valley/pull/418) changes documentation only. Physical tablet replay remains part of WP18H.

## Release evidence

- [#409](https://github.com/tametheboardgame/unicorn-valley/pull/409) EF2.1 and EF2.2 A/B at `2dfe84a9`. [PR qualification passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50317267888). [Deployment smoke passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50324891436). [Main CI passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50324891341).
- [#412](https://github.com/tametheboardgame/unicorn-valley/pull/412) EF2.2C–E at `65e8ecf2`. [PR qualification passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50474829100). [Deployment smoke passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50480712687). [Main CI failed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50480712729).
- [#413](https://github.com/tametheboardgame/unicorn-valley/pull/413) EF2.3 at `43c7ebae`. [PR qualification passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50487080031). [Deployment smoke passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50490592000). [Main CI passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50490591943).
- [#414](https://github.com/tametheboardgame/unicorn-valley/pull/414) EF2.4 at `17f9d4d2`. [PR qualification passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50492445373). [Deployment smoke passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50495577605). [Main CI passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50495577624).
- [#415](https://github.com/tametheboardgame/unicorn-valley/pull/415) EF2.5 at `12465ae9`. [PR qualification passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50497684767). [Deployment smoke passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50502428330). [Main CI failed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50502428385).
- [#416](https://github.com/tametheboardgame/unicorn-valley/pull/416) EF2.6 at `dd568acf`. [PR qualification passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50504616240). [Deployment smoke passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50509671603). [Main CI failed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50509671609).
- [#417](https://github.com/tametheboardgame/unicorn-valley/pull/417) EF2.7 at `514a695e`. [PR qualification passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50521343703). [Deployment smoke passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50524666441). [Main CI failed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50524666324).
- [#419](https://github.com/tametheboardgame/unicorn-valley/pull/419) EF2.8 at `582d77c4`. [PR qualification passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50625105935). [Deployment smoke passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50641487567). [Main CI passed](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50641487544).

Four earlier main runs failed after successful PR qualification. #412 and #416 failed backwards click direction, #412 also failed concurrent steer and Duck, and #415 and #417 exceeded the Sunbeam movement p95 budget. All three browser cases passed on a fresh local production build at `42530504` in Chromium. The full #419 main run passed including all six shards and compatibility. Keep monitoring intermittent failures under [#320](https://github.com/tametheboardgame/unicorn-valley/issues/320). These reruns do not establish the underlying cause.

## What the checks establish

- [Customisation](EF2.2E-INTEGRATED-ACCEPTANCE.md) preserves legacy colours and permanent markings. Rosie charges 2 Shimmers for hair only. The Hornsmith charges 5 after the song and workshop conversation. Bag rename and owned accessories remain free.
- The new test in `src/game/economy/UnicornTreatment.test.ts` loads a saved profile with 2 Shimmers, pays for black hair, records a Sunrise Sprint win, buys and equips the bow, then reloads. The mint coat, black moon, haircut, bow, best time and 10 Shimmers survive. A repeat win pays 8. This checks the save services with a recorded race result. The [Bag playtest](EF2.2C-BAG-PROFILE.md) covers the appearance in a race.
- Compared Git blob IDs with [Eleanor’s approved sprites](https://github.com/tametheboardgame/unicorn-valley/tree/8eadef627766b52fb65470a9a3f66b2c73a35a84/docs/art/eleanor/sprites). All nine bloom frames, shell, coin and pouch match exactly. [Glade](EF2.3-MOONFLOWER-GLADE.md), [Shell Cove](EF2.4-SHELL-COVE.md) and [Shimmers](EF2.5-SHIMMERS.md) record the in-game visual checks. Keep #411 as a source reference. Its old preview is superseded.
- The summoned Bag appears on demand. Instant access and Reduced Motion skip both transitions. The Map stays instant. EF3.3 decoration is retired.
- 131 focused tests passed across 18 files including the new journey. Reproduce with `npx vitest run src/game/economy/UnicornTreatment.test.ts BagProfile BagTiming MoonflowerCycle RaceResults RainbowCupPoints GrandFinalProgression SaveService formatShimmers StarlightBeach`. The three browser checks use `npx playwright test -g 'backwards click navigation|steers on touch-down|production world transitions'`.

## Economy baseline for EF3.4

All 16 Cup events pay 12 Shimmers for a first win, 8 for another win, 5 for second or third and 3 for another finish. Grand Finale pays 30, 15, 8 or 0 in finishing order. A retry of the same save must never grant another award. Practice pays nothing. Keep tickets separate from Shimmers.

EF2 handed over to [EF3.1](EF3.1-ARCADE-PLAN.md). WP19I, WP18H and WP17 remain open. No physical-device or whole-Valley sign-off is implied.
