---
id: VALLEY-WP01
title: Pip, the egg and Hollow Tree Nook
status: in_progress
autonomy: amber
depends_on: [R6.5-WP19-PROGRESSION-AUDIT]
parallel_safe: false
human_gate: visual_and_player_journey
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Pip dialogue and single-location handoffs, the earned egg trail and Hollow Tree entry, collision and exit
---

# Valley Lights opening chapter

The first prototype uses the existing Pip introduction, egg trail, Cottage nest, bridge echo, Hollow Tree unlock and Star Jar. Pip introduces the quiet Valley lights after the first sparkle. The egg's shell gives a reason to follow the Hollow Tree markings. The Star Jar answers that pattern and directs the player towards Sunbeam Village. The next chapter will hand off towards Echo and the Grotto.

| Beat | Player cue | Existing save evidence |
| --- | --- | --- |
| Meet Pip | Collect the sparkle and return to Pip | Opening discovery and welcome state |
| Find the egg | Follow the silver feather, moss and tracks | Existing quest steps, egg discovery and found flag |
| Check the Cottage and the Hollow Tree | The nest keeps the egg safe. Look for the spiral marks near the tree | Egg stage and existing tree quest |
| Hear the bridge and visit the Nook | Echo at the bridge, open the tree, investigate the light | Existing bridge and Nook discoveries, one Star Jar |
| Find the next light | The Jar and egg share a light. Look towards Sunbeam Village | Read the same discovery on returning saves |
| Meet Pip at Sunbeam | Find Pip just beyond the Glade entrance. Head east through the Meadow and ask Echo in Crystal Brook | The found egg and Nook light bring Pip here until the Grotto song is complete |

The first painted Pip concept retains the Glimmerling silhouette, gold scarf and compass, with existing animation and interaction anchors. It is fitted into the existing texture frame for the Glade and portrait prototype. The Nook gains root detail and light at the reward and exit as a first in-game pass. Review the character at the regular camera scale, the reading pace, and the exit and reward clarity in the playable preview. Further character poses, later Pip appearances and any final visual refinements follow review.

Old saves keep their discovered Nook, earned Star Jar, hatched Luma and quest steps. The first prototype adds no new save flags, reward grants or scripted restrictions. WP02 owns the companion implementation and WP03 owns the egg-to-hatch midpoint. WP00 integration remains a dependency for completing this package.

## Preview acceptance

David approved painted Pip and the Hollow Tree Nook in the opening story preview on 10 December 2026. The [reviewed preview](https://7cc1a5cd.unicorn-valley.pages.dev/) was built from `9966acbd795311410d779d67ed9e0c9f406a7e5c`. Keep this visual and story direction while qualifying WP01 against the integrated baseline.
