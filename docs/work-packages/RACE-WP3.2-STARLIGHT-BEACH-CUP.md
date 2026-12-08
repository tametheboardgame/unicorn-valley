---
id: RACE-WP3.2
title: Starlight Beach Cup
status: approved
autonomy: amber
depends_on: [RACE-WP2.1, RACE-WP3.1, R6.5-WP19-STARLIGHT-BEACH-FINAL-PASS]
parallel_safe: false
human_gate: beach-cup-preview
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: reviewed
test_impact_scope: Four Beach Cup events, hub navigation, Cup score and distinct trophy, Adventure and Just Games isolation, save compatibility, touch controls and race return
---

# Starlight Beach Cup

Bounded next package under owner-approved UV-D032. Start from the verified Beach release #368 at `1f934a3da0d142cbdf7ca1b4699625d0133fdce6` and the reconciled integration handoff. Retain Shoreline Surge, Skipper's quest, existing event ID, race records, gate return and Continue.

## Scope

- Complete four events: Shoreline Surge and three distinct coastal events themed around Star Dunes, Tide Pools and Moonlit Point. Detailed courses and visuals remain for implementation and preview review.
- Retain established Cup standards: four gates in one hub, combined standings, visually distinct trophy, winner podium, return to the previous gate, ambient hub music, racing music only in races, responsive tablet controls and replayability.
- Preserve existing saves, trophies, quest flags, player appearance and Adventure/Just Games isolation. Validate unlocks, finishes, score and trophy persistence, returns, Continue and real keyboard/touch journeys.
- Require full test-impact review, mandatory CI and immutable deployment smoke, owner visual acceptance and release authorisation.

## Non-goals

Do not open rail, ferry or arcade, introduce new areas or standalone games, or implement the Valley Grand Final here. The finale follows the four-Cup baseline. Broader tablet replay remains a current-game exit gate.

## Handoff test-impact review

This integration checkpoint introduces the bounded plan only, not Cup gameplay. Retain the existing Beach, race hub, return, save and Just Games contracts. Review implementation-specific test changes again on the Cup feature PR before release.
