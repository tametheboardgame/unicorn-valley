---
id: RACE-WP1
title: Race hub routes and unlock clues
status: in_progress
autonomy: green
depends_on: [RACE-WP0]
parallel_safe: true
human_gate: hub-preview-and-release
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Existing hub entry, unlock clues, saved hub restoration and return routes
---

# RACE-WP1 - Race hub routes and unlock clues

The [combined racing release in PR #361](RACE-WP2.1-RACING-PRESENTATION-AND-CUPS.md) carries this implementation and its final review. The original draft remains a record of its independently tested scope.

On 30 November 2026 David paused Crystalarium and authorised work on the existing racing hubs and systems. The [racing roadmap and inventory](https://github.com/tametheboardgame/unicorn-valley/pull/356) cover the two hubs, five regular courses and Nova's tutorial.

## First implementation

- Crystal Cup Raceway saves a normal world checkpoint. Continue now recognises that checkpoint and registers the existing on-demand scene before opening it.
- A locked Crystal Cascade offers **Check unlock** at the start gate. The clue sends players to Nova's tent and Sunrise Sprint at Rainbow Run Race Hub. The ready state retains the existing **Start race** action.
- The Rainbow Run course board describes the main gate, the Petal Parade sign and the Rainbow Cup event board. The Cup's start clues point to the corresponding hub or course entrance.
- Keep the existing unlock conditions, saved race records, five courses, Nova tutorial and Adventure/Just Games session behaviour.

## Follow-up

The local browser contracts cover the Brook entrance, locked clue, saved hub resume and Brook return. With a previously eligible save, they launch Crystal Cascade through the gate, exit and re-enter, finish the course with keyboard input, record the time and finisher ribbon, and return to the hub.

1. Verify Nova's first race and the Sunrise unlock through the actual quest hand-off. Check the regional Mooncap Trail and Shoreline Surge journeys against their progression records.
2. Record any controls, result clarity, Cup or Just Games isolation problems before changing shared race behaviour. Keep independent slices in reviewable draft PRs.

## Nova hand-off and returning saves

- The main gate, course board, Rainbow Cup board and Crystal Cascade lock point to Nova's current quest step. Where appropriate they name her tent or Picnic Hill in Rainbow Meadow.
- The tutorial returns near Nova and sets the corresponding Adventure checkpoint. Space remains the jump key through the finish. Talking to Nova after the tutorial unlocks Sunrise Sprint.
- Nova's Sunrise Sprint invitation launches that course through the shared world launcher. Existing finishes, completed quests and the unlock flag all support returning saves.
- The Wonderbook points to Petal Parade at Rainbow Run and Crystal Cascade at Crystal Cup Raceway.

Before the local workspace disconnected, 97 focused unit checks passed. Four mobile-control checks and ten hub and return checks passed across the local Chromium runs, including the Picnic Hill tutorial hand-in and Crystal Cascade finish, ribbon and Brook return. The fresh Sunrise chain was rerunning after adjusting its setup to choose Petal Parade before the tutorial hand-in. Hosted CI must verify the recovered draft head.

The browser starts with a new racing record at the Meadow checkpoint or a returning save with the picnic ready. Diagnostics place the player at existing approaches. Normal player input drives the interactions, races, exits and Continue. The provisional preview, physical tablet review and final qualification remain open. Skipper's Shoreline Surge hand-off remains in [#351](https://github.com/tametheboardgame/unicorn-valley/pull/351).

## 1 December verification

- Rainbow Run now offers **Check unlock** while its gate needs a conversation with Nova and **Start race** when the tutorial or Sunrise Sprint is available. The prompt refreshes after a save so accepting Nova's invitation updates the gate in the current visit.
- All seven hub Chromium checks passed on the follow-up. The Brook journey starts through Continue and walks through the physical entrance with movement input. The two Nova journeys cover fresh racing progress and a returning picnic save. The eligible Crystal Cup case records the Crystal Cascade finish, awards its ribbon and returns to the hub.
- [Draft CI on the previous head](https://github.com/tametheboardgame/unicorn-valley/actions/runs/46536296116) passed the fresh Sunrise chain, the returning Picnic Hill hand-in and the remaining hub contracts. The [previous preview](https://6c152f49.unicorn-valley.pages.dev) was verified against that head. The latest draft needs its own hosted checks and tablet acceptance.
- The separate [Skipper route draft](https://github.com/tametheboardgame/unicorn-valley/pull/351) passed its focused Chromium replay from clue collection and quest hand-in through reload, Shoreline Surge entry and return to Starlight Beach.

## Nova's first-race visual feedback

The tablet playtest showed Nova much smaller than the player near the finish. The tutorial had been replacing a tinted placeholder with Nova's padded world texture while retaining the placeholder's smaller dimensions. The tutorial now draws Nova's existing colours and markings in the same texture layout as the player, uses the corresponding idle and gallop poses, and positions her name relative to the sprite.

The browser scale check failed on the previous draft and passed with the fix. Three other Chromium cases passed, covering the portrait tutorial controls, the fresh-save Sunrise Sprint unlock and the returning-save Picnic Hill hand-in. A near-finish capture also confirmed the new scale in motion. All 97 focused unit checks passed. Tablet visual acceptance is open.
