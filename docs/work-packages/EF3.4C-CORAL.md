---
id: EF3.4C
title: Coral’s repeatable beachcombing reward
status: complete
autonomy: amber
depends_on: [EF3.4B]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: Existing Adventure and Just Games sessions, no new catalogue entry.
test_impact_stage: reviewed
test_impact_scope: First and repeat awards, notebook, sandbox, input, storage and Arcade spending.
---

# EF3.4C · Coral’s notebook

David approved the mixed Bakery counter and the proposed repeat trial on 22 December. [PR #424](https://github.com/tametheboardgame/unicorn-valley/pull/424) carries [selling](EF3.4B-BAKERY-SALES.md), beachcombing and the [economy review](EF3.4D-ACCEPTANCE.md) together.

## Picture Hunt approval

David approved all ten scenes for the combined release on 22 December 2026 at [6326ee2](https://github.com/tametheboardgame/unicorn-valley/commit/6326ee27b8be50e2b77ef5c5482bbd96555a7d39). Keep the current art, clue framing and level banner for this release. The [WP08B artwork follow-up](ELEANOR-FEEDBACK.md#4-final-valley-review-before-section-qualification) is non-blocking. The [final economy review](EF3.4D-ACCEPTANCE.md) retains the 2-Shimmer payout.

## My beach walk

After Coral’s three-shell story, open the notebook on Starlight Beach. Shell Cove, Starlight Tide Pools, Star Dunes and Moonlit Point tick themselves off when the player discovers them. The notebook reads the same discoveries as the world, including earlier visits. Tapping an illustration cannot mark a place as visited. The existing discovery milestones still apply. Reading the checklist pays nothing.

## Picture hunt

The separate game is available immediately inside the notebook. There is no timer, entry fee or requirement to finish the walk first. Match the circular clues to details inside the painting. Ten levels progress from a quiet morning with four targets to a midnight festival with eight. On replay the shortlist shuffles while the illustration stays intact. The festival leads back to a fresh first picture.

The five original AI-generated WebP sheets in `public/art/coral` each contain two panoramas. They load on demand. [CoralPictureHunt.ts](../../src/game/activities/CoralPictureHunt.ts) records the crop bounds and candidate centres in sheet pixels. Each clue uses a padded close-up from those same pixels. Check that the gold rim clears the subject and the level badge sits in front of the panorama. Check the matching coordinates and target sizes if replacing any artwork.

The first completed picture pays the existing 2-Shimmer milestone. Each further completion pays 2 Shimmers. Completing pictures unlocks the three original trail discoveries in order, then revisits them. The existing collection record still counts distinct pages. The separate `minigame:coral-picture-hunt` record tracks the last completed picture in the cycle. Adventure saves that record, the collection and the payment together. An incomplete picture has no effect on the save. Failed writes leave the final target available to retry. Just Games starts a separate practice run and never changes Adventure.

## Playtest

Use `?diagnostics=1&visit=coral` on the branch preview. The temporary profile starts with an empty purse after Coral’s quest. Refresh to reset it. Append `&picture=10` to jump straight to the festival, or choose any picture from 1 to 10.

1. Choose Back to Beach. Walk to the marked places, then return to the notebook south of Coral. Check that only visited places have ticks.
2. Choose Play picture hunt. Find the objects shown below the scene. Try a wrong object and a repeated find. Neither should advance the count.
3. Finish a picture and check the first payment. Choose Next picture and check the second payment. Close and reopen the notebook to check the next level.
4. On a portrait phone, swipe across the enlarged picture. With a keyboard, use Enter to begin, arrow keys to move, Enter or Space to select and Escape to leave.
5. In Just Games, complete a practice picture and check the Adventure notebook and wallet remain unchanged.
