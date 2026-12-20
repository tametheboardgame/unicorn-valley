---
id: EF2.2D
title: Title menu and permanent unicorn identity
status: complete
autonomy: amber
depends_on: [EF2.2C]
parallel_safe: true
human_gate: visual
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Returning title, New Game and Continue, salon and horn changes, Bag, save protection and touch navigation
---

# EF2.2D · Title menu and permanent unicorn identity

David accepted [EF2.2C](EF2.2C-BAG-PROFILE.md) at `f667603` on 18 December. Continue on [World draft #412](https://github.com/tametheboardgame/unicorn-valley/pull/412) above #409. The draft includes both steps so the menu change cannot ship ahead of its replacement.

## Player experience

- Returning players see Continue, New Game, Story House, Just Games and Settings. Keep the existing loading, save recovery and two-press start-over protections. The old full editor is removed from the canvas and native touch menus.
- Only an unnamed player can use the full maker. A saved player following a creator link returns to the title screen. The existing marking warning still appears before the first confirmation.
- The Bag controls names and owned accessories. The Mane Attraction edits only the mane and tail. The Hornsmith uses his separate workshop for horn shape and decoration. Keep existing prices. Cancel, unchanged designs and failed writes must not charge.
- The save service retains the exact original marking and colour, including absent legacy fields and a choice of no marking. Only the explicit New Game reset clears the identity. The existing checkpoint and backup format stays unchanged.

## Checks and playtest

- On preview hosts, `/?diagnostics=1&visit=bag` opens a temporary returning-player title. Continue and check the Bag. Refresh resets the sample. Use the ordinary preview for a separate New Game and persistence test.
- Local checks cover initial creation, legacy saves, the named-player lock, raw save writes, deliberate reset, service fields and ownership. Browser contracts cover both menu layouts, direct creator access, Back, cancellation, Continue, the two shops and saved identity.
- Run 50353555151 exposed missing Bag tab bounds and a gap below 24 pixels. Each tab now has a centred 227-pixel surface at a 251-pixel pitch. Header assertions verify both balances on the approved title row and clearance from the pockets and close target. The WebKit mobile trace also showed a Continue click with no transition. Avoid replacing button text nodes during an active press and retain the timed movement test.
- Desktop preview [4e39fd9a](https://4e39fd9a.unicorn-valley.pages.dev/?diagnostics=1&visit=bag) at `82c2e01` showed all five actions, the start-over safeguard, Continue and both Bag balances. In an ordinary new game, cancelling kept the chosen Moon editable. After confirmation a direct creator link returned to the title. Renaming to Moonbeam and removing the clip survived reload and Continue with the Moon intact.
- CI run 50358619898 found an old persistence test using an ordinary save to simulate start-over. Exercise the title's confirmed reset method and check the old appearance is cleared alongside its name and progress. All 51 targeted tests across eight files and Biome checks passed locally.
- David approved D at `87a02dc` and asked to start [EF2.2E](EF2.2E-INTEGRATED-ACCEPTANCE.md). Integrated checks and release approval are separate.

[EF2 release record](EF2-ACCEPTANCE.md#release-evidence) · Merged and deployed. Physical tablet replay remains separate.
