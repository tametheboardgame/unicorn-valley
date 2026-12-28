---
id: VALLEY-WP07B-PEARL
title: Pearl Pitch · practice and feedback
status: complete
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Owner preview accepted and combined release authorised 27 December; native WP18H remains separate.
mini_game_platform_impact: changed - pearl-pitch
test_impact_stage: reviewed
test_impact_scope: Target path, throws, accuracy, replay, rotation and Classic parity
---

# WP07B.2 · Pearl Pitch

26 December 2026. [Just Games portfolio #434](https://github.com/tametheboardgame/unicorn-valley/pull/434). Baseline round at `379aa182`. Compared the Arcade code with released `371ca6a9`, which added #432 and left this cabinet unchanged. The three skill cabinets share a preview and paid regression journey. Preserve the same scene, launcher, session and save contract.

## Nine criteria

1. Title → Just Games → Pearl Pitch. Complete five shots on the original fixed path. Observed 2 points. No crash. A beginner had to time the very first shot against a moving ring. Repeating the same path was the only next step. Low severity.
2. [First pair and three outcomes](wp07b/arcade-skills.webp). Preserve the reef, illustrated ring, dotted sight and shell banks. Separate the new practice row from the aim rectangle. Leave paid framing intact.
3. Calm teaches three fixed targets, then two drifting ones. Classic retains the original sine path. Cross tide alternates the approach with a second wave. The ring remains reachable and scores the same centre, rim and miss.
4. Three five-shot courses. The position changes by shot in the two drills. Retain automatic start. No forced unlocking, timers, extra throws or reward growth.
5. Repeated all three courses from the menu with ordinary taps. Observed 7/10 in Calm and a complete miss in Cross tide, then 10/10 on each course using the known path and a controlled browser clock. The new rotation test retained the first two points on resuming in portrait. Classic and the paid route retain identical coordinates and windows.
6. Choose before throwing by touch or press Down to cycle. Drag anywhere in the pool to align the sight. Tap Pitch or press W. Calm explains when the last two rings start moving. The aim and results require no sound. Reduced motion retains the existing straight flight.
7. The first throw locks the course. Five shot marks retain individual scores. Play again keeps the choice available and allows switching. Progress stays local to this visit.
8. Verified 0, 1 and 2 points, all five throws, count of bullseyes, final points and retry. Paid tickets and prize counter message remain unchanged.
9. Just Games entered and exited without saving. Paid touch play consumed one Shimmer, reported the actual ticket balance and returned to the Arcade. Retry showed the balance before charging again.

## Checks and remaining gates

See [the phone captures](wp07b/arcade-phones.webp). Chromium Canvas and simulated touch. Local unit and browser contracts include CabinetPractice, StarlightArcadeService, the MG-WP4 caller and input cases and WP19 Starlight Arcade. The paid journey uses a test save, three cabinets, daily redemption, exit and reload. No live saves used.

## Acceptance and cumulative review

On 27 December 2026 the owner accepted the visuals and gameplay in [the grouped preview](https://64f9d84f.everhorn.pages.dev/) at `d61905a384fcfc2356020b6943de66162d9149eb` for final testing. The review covers this group only. Device unspecified. Release authorisation remains separate.

Revalidated against d71e51fe. Reviewed the cumulative diff with no change to the accepted runtime, launcher, Adventure saves or economy. Local validation passed again with 1,250 unit tests, build, architecture, performance budgets and static smoke. Require current-head qualification, immutable smoke and integrated regression, including older profiles and physical observation.

## Released · 28 December 2026

Owner acceptance and separate release authority were met on 27 December. This family shipped through [#442](https://github.com/tametheboardgame/unicorn-valley/pull/442) with exact candidate qualification and production smoke; the [central release ledger](VALLEY-WP07B-LEDGER.md#released--28-december-2026) records the combined result and test-only #445 follow-up. Earlier checkpoint gates are historical. Native device acceptance remains WP18H.
