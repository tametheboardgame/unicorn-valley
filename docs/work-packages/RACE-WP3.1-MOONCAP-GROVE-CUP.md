---
id: RACE-WP3.1
title: Whispering Woods Cup and Crystal roster
status: in_progress
autonomy: amber
depends_on: [RACE-WP2.1]
parallel_safe: false
human_gate: woods-cup-tablet-preview
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: provisional
test_impact_scope: Woods Cup launch, score compatibility, Crystal race replacement, gate return and Just Games isolation
---

# Whispering Woods Cup and Crystal roster

The approved completion roadmap starts regional racing at Mooncap Grove. Use the shared exploration and race controls, existing Cup board and course IDs. Preserve the native touch targets, adventure appearance, personal bests, original pennant and trophies already awarded. Maintain the Meadow qualification for Crystal.

## Playable draft

- Follow the sign off the main path to the outdoor Mooncap Grove raceway. The Cup board and all four arches use the existing race entry contracts. Each race returns to its own arch.
- Mooncap Trail keeps its race ID, time and original Cup score keys. Mossy Hollow Dash is a brighter run over woodland roots. Glowfern Sprint is a faster route through the glowferns. Firefly Lantern Trail uses the shared forward-riding controls on a five-obstacle course with six sparkles. The Woods Cup uses the existing standings, score persistence and podium celebration.
- Brook Bridge Run fills Mooncap's previous Crystal slot. The two bridges, seven sparkles and its own ribbons use the side-on engine. The existing Meadow qualifications, Crystal trophies and original Valley Racing Pennant remain valid.
- All events use the canonical Adventure and Just Games variants. The world adapter passes the course ID to the race session and RaceScene selects it on arrival. This keeps the authored side-on layouts out of the title and first-playable download.

## Draft evidence and next gate

- The 926-unit suite, type checks and production build passed. The first-playable graph is 558.2 KiB gzip against the 560 KiB budget. Nine targeted Chromium checks cover course themes, all four Woods events, the Crystal gate and its replacement race, and touch steering and Duck. The landscape tablet scenario uses touch inputs to collect all six Firefly Lantern sparkles, wins the Cup, returns to the correct arch and verifies the saved podium after reload.
- Review the first walk to the raceway, event signs and tablet difficulty with the owner on the reference device. The physical playtest and required exact-head qualification govern any merge or production release.
- The independent quest and Beach work can be validated against this draft without changing its boundaries. The Beach layout reserves the raceway beside Skipper.
