---
id: VALLEY-WP08A
title: Windmill Lookout and Sunbeam homes
status: in_progress
autonomy: amber
depends_on: [VALLEY-WP07A, VALLEY-WP07B]
parallel_safe: false
human_gate: One combined visual and play review covering all four locations, followed by explicit release approval
mini_game_platform_impact: none
test_impact_stage: provisional
test_impact_scope: Exterior approach, walkable interiors, scheduled residents, dialogue, touch activities, Breeze quest, re-entry, reload and preview isolation.
---

# Windmill Lookout and Sunbeam homes

World stream, 28 December 2026. [Roadmap](../R6.5-VALLEY-STORY-AND-COMPLETION-ROADMAP.md#work-package-sequence) · [Execution handoff](VALLEY-WP08-AUTONOMOUS-HANDOFF.md).

Base main `06640f013486ab1edb1cc45c6afff971403b4a4f`. The previous World record referred to #432, integrated at `371ca6a9588e3b2315de28c81b2491fd6b41ce34`. Dot owns #452, the Story House catalogue, release and book production. No Story House, reader or integration-record changes belong here.

## Findings from playing the existing locations

- **Windmill Lookout**. The shallow view and disconnected decorations gave little indication of what to look for. The return landed beside the mill instead of its approach. Breeze could wander across the bell and talking directly did not start the ribbon story. Use a framed working observation deck, distinct silhouettes and the existing quest, with the original single pennant.
- **Rosehip**. Tapping the painted door could leave the player outside. The flat furniture gave no visible result for making tea. Align the touch area to the frontage and connect jars, cups, garden journal and a sunset conversation.
- **Bluebell**. The bells, desk and chime table lacked a common activity. Bring the three tones, ribbons and sky chart together. Keep the centre walkable and give the bench its own clear approach.
- **Sunpetal**. A text response alone left the plant pots looking unchanged. Show the packets, growing flowers and posy. Keep the potting aisle clear and the resident visible above the seat.
- **All three homes**. The shared header said Sunbeam Village indoors. Show the cottage name. Use the existing schedule and short dialogue. Leave a readable invitation when a friend is out. Effects last for this visit only. No new currency, item, quest, schema or migration.

## Acceptance

- [x] Play from each exterior with real input. Check doorway, walkable space, layering, camera, conversations, actions, return and repeat visits.
- [ ] Exercise landscape and portrait touch, fresh and returning players, reload, inventory and reward safety. Check preview separation from browser storage.
- [ ] Compare the four locations on the same playable preview. Record automated results, visual findings and limitations here.
- [ ] David reviews all four locations. Keep this draft open while feedback is pending. WP08B world art follows this review, then WP08C quests, WP08D Bag, WP08T integrated review and the separate WP09A Candylane decision.
- [ ] After approval, reconcile the full diff, ownership and test impact against current main. Require full exact-head qualification and explicit merge and release authority. Verify both production hosts and Continue after deployment.

## Draft #453, 28 December

[One playable tour](https://agent-world-wp08a-sunbeam.everhorn.pages.dev/?diagnostics=1&visit=homes) · [World draft](https://github.com/tametheboardgame/unicorn-valley/pull/453)

Choose a doorstep, then tap the door. At the mill, talk to Breeze or touch the ribbons, ring the gold bell and go in. Try the hanging chimes, rail and glint. Reload to choose another stop. Sunset brings the residents home. Untick sunset to find letters on their seats in the morning. This chooser uses the existing in-memory preview store only in development and on Pages preview hosts.

![Captured game views in pairs, baseline at left and draft at right. Rows show Windmill Lookout, Rosehip, Bluebell and Sunpetal.](evidence/wp08a-interiors.jpg)

Captured in Chromium at 1280 by 720 logical pixels, reduced for the comparison. These are room views for composition, with scene selection used to align the baseline. The draft cottages show sunset occupancy. The separate browser journeys below use exterior doors.

- **Lookout**. The panorama follows the clock. Use the rail for a clue, ring the hanging chimes and spot the glint beside the telescope to reveal the flower trail. The landing uses the authored approach. Checks cover the deck limits, return, repeat discovery and one saved pennant.
- **Rosehip**. Choose rosehip, honey or mint. Pour for two and press a flower in the journal. The chair offers a note when Rosehip is out. After tea, talk about the biscuits.
- **Bluebell**. Ring the cabinet bells, change the ribbons on the chimes and trace the sky chart. The bell choice changes the sound and pattern. Use the open aisle, away from the desk.
- **Sunpetal**. Choose seeds, water the pots and fill the vase. Play revealed the original bench hid the resident and the rightmost choice could send the player into a gap. The seat now draws behind Sunpetal and the packets use the open aisle.
- All four use scene-owned drawing surfaces and the existing walking and interaction systems. Animated details respect reduced motion. Only the sky and window backgrounds repaint when the clock changes. The preview chooser and temporary room choices never add save fields.

### Checks during iteration

- Eight existing browser scenarios passed covering three interiors, frontages, physical cues, meadow depth and the walkable deck. The new four touch journeys passed in focused Chromium runs, including rotating the viewport, closing conversation, exit/re-entry, Continue, inventory and reward checks. Only the exterior approach is positioned by diagnostics. A nameless diagnostic player could not use Continue, so the tests now start from the title with a named player in a disposable profile. The game never receives a second seeded save on reload.
- Added two traversal contracts in `src/game/world/WindmillLookoutMap.test.ts` and real-input journeys in `tests/play/valley-wp08a-homes.spec.ts`. No existing tests or limits changed.
- All 1,318 unit tests passed across 219 files. Draft build passed formatting, lint (warnings remain), types, architecture, static smoke and performance limits. Startup was 538.9 KiB gzip of 560, with 112 of 112 chunks. Keep the chunk budget under review.
- The contact sheet and emulated touch evidence do not cover native tablet feel. Owner acceptance, protected qualification, merge and release remain open.
- Draft CI on `edcd112b` flagged incomplete archive metadata and an unowned browser spec. Added the archive fields and registered the spec with World navigation. Local project validation and all 106 verification policy checks passed. The slow local software WebGL path exceeded the default end-to-end deadline. Keep all checks, budgets and assertions intact and verify the browser journeys separately from the manual preview.
