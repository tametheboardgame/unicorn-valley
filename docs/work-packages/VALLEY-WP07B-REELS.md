---
id: VALLEY-WP07B-REELS
title: Starlight Reels · practice and feedback
status: complete
autonomy: amber
depends_on: [VALLEY-WP00]
parallel_safe: true
human_gate: Owner preview accepted and combined release authorised 27 December; native WP18H remains separate.
mini_game_platform_impact: changed - starlight-reels
test_impact_stage: reviewed
test_impact_scope: All cabinets, row guidance, active stop timing, match feedback and distinct paid receipts
---

# WP07B.2 · Starlight Reels

26 December 2026. [Just Games portfolio #434](https://github.com/tametheboardgame/unicorn-valley/pull/434). Baseline round at `379aa182`. Compared the Arcade code with released `371ca6a9`, which added #432 and left this cabinet unchanged. The three skill cabinets share a preview and paid regression journey. Preserve the same scene, launcher, session and save contract.

## Nine criteria

1. Title → Just Games → Starlight Reels. Played Easy, Medium and Hard to a result. All three baseline runs yielded zero. The only difference was speed and the result said Round complete without explaining why. Low severity teaching gap.
2. [Third pair and scored rows](wp07b/arcade-skills.webp). Keep the themed cabinets, named icons and full visible strip. Enlarge portrait symbol names. The triangle and row outline help readers follow an alignment. Confirmed matches remain highlighted across all three columns.
3. Easy previews the rows that would match if stopped now. Medium outlines only pairs already locked, leaving the final stop unaided. Hard keeps the fastest original timing with no guide. Only Just Games offers assistance.
4. Retain three stops, three rows and the original strip. The player chooses between one row now or waiting for several rows. Unit tests compare the visible window, alignments and every starting position at all three speeds.
5. Replayed all three by touch. Checked the zero-match feedback and used controlled stop timing to test full alignments. The paid test compared the on-screen rows with the ticket change and checked the other two machines at zero balance.
6. Pick the first row, follow matching symbols, use Stop or S. An unmatchable last reel explains that no pair remains. No automatic stops, invented near wins, sound dependency, purchase prompts or extra stakes.
7. Replay freely or select another cabinet from the menu. Removing assistance changes the memory and tracking task without hiding existing choices.
8. Only three identical symbols on a horizontal row count. A pair alone earns nothing. Two points or tickets per matching row. No-match now explains the goal. An unsaved receipt retains the existing save retry contract.
9. Keep the three physical machines, separate receipt IDs and original timings. No new odds or payout rules. Free results are isolated from the paid balance.

## Checks and remaining gates

See [the phone captures](wp07b/arcade-phones.webp). Chromium Canvas and simulated touch. Local unit and browser contracts include CabinetPractice, StarlightArcadeService, the MG-WP4 caller and input cases and WP19 Starlight Arcade. The paid journey uses a test save, three cabinets, daily redemption, exit and reload. No live saves used.

## Acceptance and cumulative review

On 27 December 2026 the owner accepted the visuals and gameplay in [the grouped preview](https://64f9d84f.everhorn.pages.dev/) at `d61905a384fcfc2356020b6943de66162d9149eb` for final testing. The review covers this group only. Device unspecified. Release authorisation remains separate.

Revalidated against d71e51fe. Reviewed the cumulative diff with no change to the accepted runtime, launcher, Adventure saves or economy. Local validation passed again with 1,250 unit tests, build, architecture, performance budgets and static smoke. Require current-head qualification, immutable smoke and integrated regression, including older profiles and physical observation.

## Released · 28 December 2026

Owner acceptance and separate release authority were met on 27 December. This family shipped through [#442](https://github.com/tametheboardgame/unicorn-valley/pull/442) with exact candidate qualification and production smoke; the [central release ledger](VALLEY-WP07B-LEDGER.md#released--28-december-2026) records the combined result and test-only #445 follow-up. Earlier checkpoint gates are historical. Native device acceptance remains WP18H.
