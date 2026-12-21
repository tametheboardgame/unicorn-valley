---
id: EF3.2A
title: A Hop from Home
status: waiting_human
autonomy: amber
depends_on: [EF3.1B]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Rainbow Meadow navigation, discovery steps, saved quest progress and Wonderbook goals
---

# EF3.2A · A Hop from Home

[EF3.1B](EF3.1B-ARCADE.md) merged in #421 at 5577aca0. [Main CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50775864390) passed after retrying the failed jobs. [Deployment smoke](https://github.com/tametheboardgame/unicorn-valley/actions/runs/50775864001) passed. #422 tracks the separate timing improvements.

## Playtest

[Start in Rainbow Meadow](https://agent-world-ef3-2-missing-cr.unicorn-valley.pages.dev/?diagnostics=1&scene=meadow). Find the mint spotted roof near the butterflies. Follow the little purple flowers to the right of Rainbow Pond. Say hello to Dottie and take her back to the den. Try returning to play with her.

- Can a child find her using the clue and the flower trail? Check Book > Goals for the current hint.
- Try meeting her at the pond first. She should follow without a trip to the empty den.
- Reload during the walk and after the return. Check for a single friend and one completion.
- Try touch, keyboard and reduced motion. Check the den leaves space for the path and disc practice.

Dottie is a working name. Both mint poses come from Eleanor’s approved artwork in #411 at 8eadef62. The new den and trail are specific to Rainbow Meadow. The two discoveries use the existing quest save format. Only explicitly opted-in steps can recognise an earlier discovery.

## Playtest feedback, 21 December

David confirmed the rescue works. Widened the artwork bounds to show both leaf tips at the original building scale. Removed the den-only fade pending the [Valley-wide building review](ELEANOR-FEEDBACK.md#future-building-visibility-pass).

## After acceptance

Prototype the golden critter at Crystal Brook and the pink one in Whispering Woods with different movement and clues. Confirm habitats during review. Consider a Wonderbook collection page alongside Goals.

David selected a brand-new Arcade cabinet with its own critter game. Unlock it permanently once all three are home. This pilot leaves all Arcade access and currency unchanged. Before release, test older saves, area changes, rescues in any order, interrupted saves and exactly one permanent unlock. No rescue may require access to the new cabinet.
