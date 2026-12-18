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

- [ ] **[EF1.8 · Exploration camera follow](EF1.8-EXPLORATION-CAMERA.md).** New owner-reported defect: the unicorn can run off the screen. Prioritise a separate bounded repair; keep the player close to the centre while walking, allow only a slight bounded offset during galloping, and never let the controllable unicorn leave the visible gameplay viewport. Verify across regions, interiors, scene transitions, orientation/resize, click and touch movement, gallop, stop and reversal. Preserve camera bounds and deliberate cutscene/race framing. Do not modify movement speeds or race physics to compensate. Coordinate shared code with the existing EF2 draft.

## 2. Smaller improvements and artwork

- [x] **[EF2.1 · Initial creator and permanent identity](EF2.1-BLACK-COAT.md).** Replace visible fixed colour presets with custom colour pickers only for body, eyes, mane, tail and marking. Support pure black and retain painted contrast. Preserve legacy preset IDs when loading existing saves. Warn and explicitly confirm that the chosen marking (including its colour or no marking) is permanent on creation.
- [ ] **EF2.2 · In-world customisation services.** Deliver as one coordinated release with EF2.1; complete the following ordered substeps before removing My Unicorn from the title menu. [Design and acceptance details](EF2.1-BLACK-COAT.md). Preserve the numbering of EF2.3–EF3.4.

### EF2.2 delivery substeps (approved 15 December)

18 December update. EF2.1 and services A/B shipped in [#409](https://github.com/tametheboardgame/unicorn-valley/pull/409). David approved the [Bag preview](EF2.2C-BAG-PROFILE.md) at `f667603`. The [title and identity changes](EF2.2D-MENU-AND-IDENTITY.md) follow in World draft [#412](https://github.com/tametheboardgame/unicorn-valley/pull/412). Integrated acceptance and release are still pending.

- [x] **EF2.2a · The Mane Attraction.** Add a hairdresser in Rainbow Meadow, immediately above the Sunbeam Village direction sign in the open grassy area to the left of the windmill (owner screenshot, 15 December). Leave Sunbeam Village itself unchanged. Approve footprint, path and interior before final artwork. Provide coat and eye colour, mane style/colour and tail style/colour.
- [x] **EF2.2b · Hornsmith.** Expand the Crystal Grotto (Crystal Cavern) with a crystal artisan's workshop. Owner preference is a dwarf or other non-unicorn craftsperson; dwarf-style character is the initial design direction. Unlock horn services when the existing three-crystal song puzzle is complete, including already-completed saves. Preserve Echo, the pool, all three crystal interactions, the Crystalarium table and safe entrance/exit routes. Review the new layout and NPC visually.
- [ ] **EF2.2c · Bag accessories.** Keep accessory purchases in the existing Sunbeam Village shop. Equip, remove or swap owned accessories from the Bag outside active races/activities. Preserve existing equipment and ownership; allow renaming from the Bag profile.
- [ ] **EF2.2d · Menu and identity enforcement.** Remove My Unicorn only once the replacement services are reachable. Use the shared creator renderer and draft state, restrict each service to its permitted fields, and prevent any post-creation marking changes in the underlying save/update path, not just the interface. Preview, confirm, cancel and reload safely.
- [ ] **EF2.2e · Integrated acceptance.** Verify new and existing saves, correct permanent marking and legacy colour retention, all service restrictions, ownership, puzzle persistence, touch layouts, races and navigation. Agree salon/horn treatment prices against the economy review; do not make an unapproved price or progression change. Qualify the exact release head and obtain owner approval before merging/deploying.

### Remaining EF2 improvements (unchanged)

- [ ] **EF2.3 · Moonflower Glade.** Use Eleanor’s moonflower sketch. Check that the lunar shape reads at normal play size, including against foliage.
- [ ] **EF2.4 · Shell Cove.** Adapt her shell silhouettes and details. Compare them on sand and in inventory without changing collection behaviour.
- [ ] **EF2.5 · Shimmer icon.** Adapt her sketch into one reusable icon. Compare the smallest price and balance displays beside tickets. Keep text labels accessible.
- [ ] **EF2.6 · Grand Finale.** Give first place a substantial Shimmer payout, second less and third a smaller positive amount. Agree values against shop prices. Check podium, wallet and reload for exactly one award.
- [ ] **EF2.7 · Race earnings.** Model all events against the cost of a typical shop purchase. Separate first wins, repeats, other finishes and pickups. Decide participation amounts from playtesting. Check replays, restarts and saved wins for duplicate bonuses.
- [ ] **EF2.8 · Wearable Bag.** Show the existing Bag on the moving unicorn in both directions. Check layering and inventory access. Keep decoration for EF3.3.

**Block review.** Compare the three designs with Eleanor’s references before final art approval. Test an existing save through customisation, a race, purchase and reload. Record the agreed reward schedule for EF3.4.

## 3. Larger passes

Deliver these as separate work packages. Review each design before broad implementation. Keep World and Just Games changes on their own branches where practical, with shared save and reward changes coordinated at integration.

### EF3.1 · Arcade overhaul

- [ ] Inventory every playable game and machine. Capture each at matching tablet portrait and landscape sizes. Record playable bounds, controls, scores and unused framing.
- [ ] Expand the play area first. Keep controls reachable and targets aligned without cropping or stretching. Review one representative game before rolling out the layout.
- [ ] Replace basic graphics game by game with bespoke backgrounds, pieces, feedback and animations. Preserve physics, difficulty, scoring and payouts. Compare matched screenshots, performance, pause, exit and return for every game.

### EF3.2 · Valley wildlife and the missing critters

- [ ] Review Eleanor’s creatures and agree habitats, behaviours and one Arcade game as the quest reward. Preserve access to the rest of the Arcade and existing unlocks.
- [ ] Prototype one creature from discovery to safe return. Expand across the Valley with distinctive movement and clues. Track each critter once and show progress in the quest log.
- [ ] Test interrupted searches, revisiting areas, reload, the final return and a single permanent unlock. Check older saves and ensure the reward cannot block the route needed to finish the quest. Consider a Wonderbook collection page during design.

### EF3.3 · Bag customisation

- [ ] Build on EF2.8 with styles, colours, decorations and collectible or purchasable accessories. Preview and cancel before committing a choice.
- [ ] Persist ownership separately from the equipped look. Check layering, inventory access, repeat purchases and older saves with a default Bag.

### EF3.4 · Expanded economy

- [ ] Use EF2.6 and EF2.7 as the baseline. Define saleable items, buyback values and additional earning routes. Protect quest items, unique rewards and equipped items.
- [ ] Show quantity and proceeds before confirming a sale. Check cancellation, repeat input, save recovery and buy/sell loops. Compare time to afford ordinary and premium items for new and returning players.

## 4. Final Valley review before section qualification

The owner added explicit review requirements on 15 December. Deliver them in the [Valley completion programme](../R6.5-VALLEY-STORY-AND-COMPLETION-ROADMAP.md#work-package-sequence), not as duplicated EF3 implementations. WP08A: rebuild Windmill Lookout interior and bring the three Sunbeam Village homes (Rosehip, Bluebell and Sunpetal) to life. WP08B: full Whispering Woods art pass, targeted Crystal Brook and other remaining weak areas. WP08C: complete end-to-end quest and unlock audit, fix regressions; WP08D: Bag usability and small visual uplift building on EF2.8/EF3.3. WP07A/B/C: review every playable mini-game and existing Story House title, including Arcade, golf, race/trail and Crystalarium. WP08T integrates the core Valley review. WP09A–T completes Candyland. WP09M completely redesigns the Map and reconciles Wonderbook after the final places, quests, and routes are complete. WP19I/WP18H/WP17 remain mandatory.

## Completion

For each block, link implementation PRs, targeted regression checks, playtest evidence and unresolved decisions. Follow [testing](../../TESTING.md) and [acceptance](../../ACCEPTANCE.md) before release. Preserve WP19I, WP18H and WP17 as existing section gates. Player-owned businesses are parked in the [future backlog](../../ROADMAP.md#future-player-owned-businesses).
