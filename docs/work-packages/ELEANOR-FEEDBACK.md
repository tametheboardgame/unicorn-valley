---
id: EF1.1
title: Eleanor playtest roadmap starting with first movement
status: in_progress
autonomy: green
depends_on: []
parallel_safe: true
human_gate: none
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Documentation only, sequencing and acceptance evidence for #393
---

# Eleanor’s playtest roadmap

Approved order · 15 December 2026 · [Original observations #393](https://github.com/tametheboardgame/unicorn-valley/issues/393) · [Engineering release #405](https://github.com/tametheboardgame/unicorn-valley/pull/405)

Start with a saved unicorn and a new player on the released build. Work down the list in order. A tick means the result has been checked and linked to evidence. A report still needs reproduction. Keep a before/after capture for artwork and record device, orientation, save state and route for defects. If a sketch is missing, leave that item open and continue independent work in order.

## 1. Fixes and verification

EF1 is technically qualified and released in [#407](https://github.com/tametheboardgame/unicorn-valley/pull/407); see [verified closeout](EF1-PLAYTEST-FIXES.md). Items below distinguish automated/owner acceptance from still-outstanding physical-tablet replay.

- [ ] **EF1.1 · First steps.** #405 includes the movement repair. Verify cold start, Continue and warm reload on production. Compare distance over equal held-input intervals with steady walking on the same surface. Check touch and keyboard for sluggish starts or sudden acceleration.
- [x] **EF1.2 · Beach arrival.** Walk from Whispering Woods to Starlight Beach. Arrive at the Woods path. Leave the Arcade separately and confirm its exit still returns to the Arcade doorstep. Test both routes twice in one save.
- [x] **EF1.3 · Home arrival.** Spawn just inside the front door, clear of the exit trigger. Release movement, turn and leave again without a bounce or an involuntary walk into the room.
- [x] **EF1.4 · Vending labels.** Keep Rainbow Glaze Doughnut and its selection number fully readable side by side. Check the longest labels in both tablet orientations.
- [x] **EF1.5 · Vending payments.** Establish the advertised price and currency. Record both balances and inventory before and after purchase and reload. A successful vend charges once and delivers once. Check insufficient funds, jams, retry and double taps for lost money or duplicate items.
- [x] **EF1.6 · Woods Cup exit.** Approach the door from either side by touch and keyboard. Exit must take priority at the door. Keep View Cup available beside the pedestal.
- [x] **EF1.7 · Shimmer naming.** Share one formatter for 0 Shimmers, 1 Shimmer and 2 Shimmers across prices, balances, rewards, dialogue and accessible labels. Add CI fixtures that fail on currency aliases and formatter bypasses while allowing visual sparkles and separate Arcade tickets.

**Remaining physical-device review.** Replay the complete Woods, Beach, Arcade and home route on tablet. Attach the results and balance evidence to #393. Resolve any remaining reproducible failures before signing off.

- [x] **[EF1.8 · Exploration camera follow](EF1.8-EXPLORATION-CAMERA.md).** New owner-reported defect: the unicorn can run off the screen. Prioritise a separate bounded repair; keep the player close to the centre while walking, allow only a slight bounded offset during galloping, and never let the controllable unicorn leave the visible gameplay viewport. Verify across regions, interiors, scene transitions, orientation/resize, click and touch movement, gallop, stop and reversal. Preserve camera bounds and deliberate cutscene/race framing. Do not modify movement speeds or race physics to compensate. Coordinate shared code with the existing EF2 draft.

## 2. Smaller improvements and artwork

- [x] **[EF2.1 · Initial creator and permanent identity](EF2.1-BLACK-COAT.md).** Replace visible fixed colour presets with custom colour pickers only for body, eyes, mane, tail and marking. Support pure black and retain painted contrast. Preserve legacy preset IDs when loading existing saves. Warn and explicitly confirm that the chosen marking (including its colour or no marking) is permanent on creation.
- [x] **EF2.2 · In-world customisation services.** Deliver as one coordinated release with EF2.1; complete the following ordered substeps before removing My Unicorn from the title menu. [Design and acceptance details](EF2.1-BLACK-COAT.md). Preserve the numbering of EF2.3–EF3.4.

### EF2.2 delivery substeps (approved 15 December)

- [x] **EF2.2a · The Mane Attraction.** Add a hairdresser in Rainbow Meadow, immediately above the Sunbeam Village direction sign in the open grassy area to the left of the windmill (owner screenshot, 15 December). Leave Sunbeam Village itself unchanged. Approve footprint, path and interior before final artwork. Rosie changes only mane and tail styles and colours. Coat and eyes are set at creation.
- [x] **EF2.2b · Hornsmith.** Expand the Crystal Grotto (Crystal Cavern) with a crystal artisan's workshop. Owner preference is a dwarf or other non-unicorn craftsperson; dwarf-style character is the initial design direction. Unlock horn services when the existing three-crystal song puzzle is complete, including already-completed saves. Preserve Echo, the pool, all three crystal interactions, the Crystalarium table and safe entrance/exit routes. Review the new layout and NPC visually.
- [x] **EF2.2c · Bag accessories.** Keep accessory purchases in the existing Sunbeam Village shop. Equip, remove or swap owned accessories from the Bag outside active races/activities. Preserve existing equipment and ownership; allow renaming from the Bag profile.
- [x] **EF2.2d · Menu and identity enforcement.** Remove My Unicorn only once the replacement services are reachable. Use the shared creator renderer and draft state, restrict each service to its permitted fields, and prevent any post-creation marking changes in the underlying save/update path, not just the interface. Preview, confirm, cancel and reload safely.
- [x] **EF2.2e · Integrated acceptance.** Verify new and existing saves, correct permanent marking and legacy colour retention, all service restrictions, ownership, puzzle persistence, touch layouts, races and navigation. Agree salon/horn treatment prices against the economy review; do not make an unapproved price or progression change. Qualify the exact release head and obtain owner approval before merging/deploying.

### Released artwork, rewards and Bag

- [x] **[EF2.3 · Moonflower Glade](EF2.3-MOONFLOWER-GLADE.md).** Approved 19 December 2026 on #413. Eleanor’s three varieties cycle through lunar stages. Collect glowing seeds without removing the plants. Willow’s garden and the cottage use the same artwork.
- [x] **[EF2.4 · Shell Cove](EF2.4-SHELL-COVE.md).** Approved 19 December 2026 on #414. Eleanor’s Sunrise Spiral appears on the shore and in both Bag views. Collection behaviour is unchanged.
- [x] **[EF2.5 · Shimmer icon](EF2.5-SHIMMERS.md).** Approved 19 December 2026 on #415. Eleanor’s coin appears on the HUD and shop prices. Her pouch sits beside the Shimmer balance in the Bag. Ticket counts remain separate.
- [x] **[EF2.6 · Grand Finale](EF2.6-GRAND-FINALE.md).** Approved 19 December 2026 on #416. Each Adventure podium pays 30, 15 or 8 Shimmers once. Save retries preserve the balance.
- [x] **[EF2.7 · Race earnings](EF2.7-RACE-EARNINGS.md).** Approved 19 December 2026 on #417. All 16 events pay 12 / 8 / 5 / 3 Shimmers for first wins, repeat wins, other podiums and remaining finishes.
- [x] **[EF2.8 · Summoned Bag](EF2.8-SUMMONED-BAG.md).** Approved on #419 on 20 December 2026. Flash in, look inside, then show the inventory. Reverse on close. Allow instant access in Settings.

**[Block review complete](EF2-ACCEPTANCE.md).** Artwork matched the approved source, the returning-player journey passed and EF3.4 has a recorded reward baseline.

## 3. Larger passes

Deliver these as separate work packages. Review each design before broad implementation. Keep World and Just Games changes on their own branches where practical, with shared save and reward changes coordinated at integration.

### EF3.1 · Arcade overhaul

[Audit](EF3.1A-ARCADE-AUDIT.md) and [release evidence](EF3.1B-ARCADE.md) for #421. Physical tablet timing remains a separate check.

- [x] Inventory every playable game and machine. Capture each at matching tablet portrait and landscape sizes. Record playable bounds, controls, scores and unused framing.
- [x] Expand the play area first. Keep controls reachable and targets aligned without cropping or stretching. Review one representative game before rolling out the layout.
- [x] Replace basic graphics game by game with bespoke backgrounds, pieces, feedback and animations. Preserve physics, difficulty, scoring and payouts. Compare matched screenshots, performance, pause, exit and return for every game.

### EF3.2 · Valley wildlife and the missing critters

- [x] Review [Critter Crossing](EF3.2C-CRITTER-CROSSING.md) as the reward for returning all three friends. Preserve access to the rest of the Arcade and existing unlocks.
- [x] Prototype one creature from discovery to safe return. David accepted Dottie’s rescue and the revised den.
- [x] Playtest [the three rescues](EF3.2A-MEADOW-CRITTER.md) across the Valley. Check the clues, movement, individual progress and total in Goals.
- [x] Test interrupted searches, revisiting areas, reload, the final return and a single permanent unlock. Check older saves and ensure the reward cannot block the route needed to finish the quest. Consider a Wonderbook collection page during design.

### EF3.3 · Retired

David and Eleanor dropped Bag decoration when they chose the summoned Bag. Unicorn accessories remain available.

### EF3.4 · Expanded economy

[EF3.4A review](EF3.4A-ECONOMY.md) records current prices and rewards. [EF3.4B mixed Bakery sales](EF3.4B-BAKERY-SALES.md) extends the accepted bread trial to eight eligible treats in the combined release. [EF3.4C](EF3.4C-CORAL.md) adds automatic beach discoveries and ten shuffled picture hunts for Coral. [EF3.4D](EF3.4D-ACCEPTANCE.md) retains 1 Shimmer per eligible treat and 2 per completed picture after the combined review.

- [x] Use EF2.6 and EF2.7 as the baseline. Define saleable items, buyback values and additional earning routes. Protect quest items, unique rewards and equipped items.
- [x] Show quantity and proceeds before confirming a sale. Check cancellation, repeat input, save recovery and buy/sell loops. Compare time to afford ordinary and premium items for new and returning players.

## 4. Final Valley review before section qualification

The owner added explicit review requirements on 15 December. Deliver them in the [Valley completion programme](../R6.5-VALLEY-STORY-AND-COMPLETION-ROADMAP.md#work-package-sequence), not as duplicated EF3 implementations. WP08A: rebuild Windmill Lookout interior and bring the three Sunbeam Village homes (Rosehip, Bluebell and Sunpetal) to life. WP08B: full Whispering Woods art pass, targeted Crystal Brook and other remaining weak areas. WP08C: complete end-to-end quest and unlock audit, fix regressions; WP08D: Bag usability and small visual uplift building on EF2.8. WP07A/B/C: review every playable mini-game and existing Story House title, including Arcade, golf, race/trail and Crystalarium. WP08T integrates the core Valley review. WP09A–T completes Candyland. WP09M completely redesigns the Map and reconciles Wonderbook after the final places, quests, and routes are complete. WP19I/WP18H/WP17 remain mandatory.

- [ ] **WP08B · Coral’s Picture Hunt, second artwork pass.** Review all ten panoramas at full resolution and at play size. Start with the pudding-carrying unicorn on the pirate ship, the rearing unicorn and the unicorn partly hidden behind the raccoon in David’s 22 December examples. Correct extra, missing or fused legs, misplaced hooves and awkward overlaps with props and neighbouring characters. Preserve natural occlusion. Compare before and after on tablet and portrait phone. Recheck the clue crops, tap areas and found circles wherever a subject moves. [Current release approval](EF3.4C-CORAL.md#picture-hunt-approval).

## Future building visibility pass

- [ ] Give every building in the Valley the same behaviour when it hides the unicorn. Fade only the overlapping building while the unicorn walks behind it, then restore full opacity on exit. Check overlapping roofs, doors, collisions, touch targets and scene changes. Keep Dottie’s den opaque until this shared behaviour is ready.

## Completion

For each block, link implementation PRs, targeted regression checks, playtest evidence and unresolved decisions. Follow [testing](../../TESTING.md) and [acceptance](../../ACCEPTANCE.md) before release. Preserve WP19I, WP18H and WP17 as existing section gates. Player-owned businesses are parked in the [future backlog](../../ROADMAP.md#future-player-owned-businesses).
