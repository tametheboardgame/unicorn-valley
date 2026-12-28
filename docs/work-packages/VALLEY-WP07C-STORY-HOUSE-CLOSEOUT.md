---
id: VALLEY-WP07C
title: Story House close-out
status: complete
autonomy: amber
depends_on: [VALLEY-WP07B]
parallel_safe: true
human_gate: Grouped visual and reading-flow acceptance for repairs; separate production release authority.
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Reader presentation, semantic bookmark reflow and page lifecycle; existing title and Adventure routes, published catalogue and save contract remain.
---

# VALLEY-WP07C · Story House close-out

## Objective

Verify and finish the 17 existing Story House titles from the title menu and Adventure entrance, preserving the published catalogue and the player’s own reading progress. The [Valley completion programme](../R6.5-VALLEY-STORY-AND-COMPLETION-ROADMAP.md#work-package-sequence) defines the scope. David authorised the existing-title audit on 28 December 2026 at 12:08 GMT. This working package uses the verified #450 baseline; root integration checkpoint #451 merged as `06640f013486ab1edb1cc45c6afff971403b4a4f` and this candidate includes that base.

## Scope and invariants

- Inventory the real catalogue and compare the 17 titles, chapter and navigation metadata, art and reader entry points. Flag discrepancies rather than silently creating, removing or renaming books.
- Play ordinary reading journeys from each entry: open, move forwards and backwards, finish, return, reopen and resume. Verify progress and existing save behaviour on fresh and existing disposable profiles.
- Check text legibility, layout, touch controls, portrait/landscape rotation, reduced motion and return destinations. Record reproducible defects and before/after evidence; repair actual issues in the reader or catalogue only as needed.
- Keep existing content IDs, storage keys, world routes, learned progress and save compatibility. Do not introduce new books, game areas or a new reader architecture; rights for broader distribution are a separate consideration. Later Story House expansion remains deferred.
- Use the Story House stream, coordinate any shared owners, and refresh against current integrated main. Do not merge unrelated work into this package.

## Validation and acceptance

Review the existing Story House discovery, library and reading service tests and browser story-home contract. Confirm each of the 17 titles has usable ordinary reading and return evidence; test both entry routes, progress restoration, interrupted reading and orientation. Test altered paths with real input; preserve existing assertions and budgets. Report native hardware observations separately from automated touch simulations.

Group any material gameplay/visual fixes for owner review; re-evaluate final cumulative test impact against the actual code diff. Obtain separate release authority and qualify the exact candidate, immutable preview, merge and production smoke under the established rules. Preserve the old game address and outstanding device acceptance.

After WP07C is qualified, hand off to WP08 whole-Valley polish. WP19I, WP18H and WP17 remain later completion gates. Starting the audit did not authorise production. David approved the grouped preview and explicitly instructed merge and deploy at 13:23 GMT on 28 December; full exact-head qualification remains mandatory.


## Initial audit · 28 December 2026

Baseline `125307e5872c1e9ee70083d2d7461b5631477048` (#450) is deployed and verified. Published catalogue contains 17 titles, 29 selectable text editions (12 dual, five single), 621 chapter/page references and 937 distinct referenced asset paths. All exist; 316 referenced image files decode with Pillow, 31 available cover choices visually reviewed as a contact sheet. Existing historic, modern and author-supplied artwork retained; no rights or additional book scope. Catalogue generator check and all 16 reader/discovery/service units passed. Full title-menu sweep used real card, edition and Next/Previous/Finish buttons in a fresh disposable local Chromium context, all 29 editions and 621 chapter/page references, completion records persisted, no JS or story-response errors; returned to title. The separate Adventure sweep starts from a disposable Sunbeam Village scene fixture, uses the ordinary Story House entrance and story-table action, then the same reader controls. This is simulated browser evidence, not a native tablet or unguided Adventure replay. Keep #329 future expansion deferred, no changes to its branch or rights inquiry.

| Published title | Modern/default chapters/pages | Classic pages | Title-menu completion |
|---|---:|---:|---|
| Alice's Adventures in Wonderland | 12 | 71 | Pass |
| Five Children and It | 11 | 125 | Pass |
| Snow-White and Rose-Red | 5 | 9 | Pass |
| The Duck Bread Baker | 41 | — | Pass |
| The Elves and the Shoemaker | 1 | 5 | Pass |
| The Hare and the Tortoise | 1 | — | Pass |
| The Lantern at the Edge of the Woods | 4 | — | Pass |
| The Lion and the Mouse | 1 | — | Pass |
| The Princess and the Goblin | 12 | 127 | Pass |
| The Princess and the Pea | 3 | 3 | Pass |
| The Tale of Jemima Puddle-Duck | 5 | 10 | Pass |
| The Tale of Peter Rabbit | 5 | 10 | Pass |
| The Town Mouse and the Country Mouse | 1 | — | Pass |
| The Twelve Dancing Princesses | 5 | 7 | Pass |
| The Ugly Duckling | 6 | 11 | Pass |
| The Wonderful Wizard of Oz | 10 | 101 | Pass |
| Thumbelina | 6 | 13 | Pass |


## Confirmed improvements in this draft

- Leading authored headings exactly matching the generated chapter heading were visibly duplicated. 87 matching published chapter references, no heading-only first blocks. Suppress only the duplicate leading heading in its existing block, preserving authored text, asset mapping, block IDs and real subheadings. The classic Alice typographic asterisk separators are rendered as thematic breaks rather than hollow/empty inline formatting. No manuscript or artwork content changed.
- Narrow dual-edition reading toolbars clipped controls off the right edge; the fixed toolbar wraps complete labelled groups with slightly larger compact controls. At 390 × 844 all controls are accessible while the reading scroller retains space. Existing picture-book layout preserved.
- Reproduced Alice Modern moving from `the-long-fall` to `a-rabbit-with-a-watch` when font size increased, and Classic moved from its fourth block to later/earlier content after resize or reopen. Preserve a semantic chapter/block/fraction through text-size, spacing, viewport/orientation reflow and instant bookmark restoration. Suppress layout-generated scroll updates while settling; flush visible reading position on pagehide. No new save schema or new preference; default and alternate editions remain separate. Paged picture book retains exact page progress and real touch/navigation.
- Local representative corrected Modern and Classic position probes retained the original anchors across font/viewport changes and reopen. The added browser contracts cover narrow controls, duplicate heading, independent edition bookmarks, pagehide/reload and unchanged non-reading Adventure state. Repeated local reader contract qualification passed all six executions (two tests repeated three times) on the final lifecycle candidate, with the hidden-document flush contract exercised before pagehide. The isolated interior and illustration preferences tests passed 2/2 on that same build, including real movement after returning to the room. Full authoritative qualification is still mandatory after human acceptance.


## Completed local audit results

All 29 editions, all 621 chapter/page references, across the 17 published titles passed the separate Adventure sweep on the reader repair candidate. The ordinary entrance, story-table action, card/edition selection, page controls, finish and return were exercised using disposable scene fixtures. Completion persisted and the return scene was `VillageInteriorScene`, with no page errors or failed story responses. The title-menu sweep on the baseline independently passed the same 29/29 and 621/621 counts. In addition to the pagehide fallback, the final candidate flushes a changed reading position when the document becomes hidden, deduplicating a subsequent pagehide write on that departure. This is browser-simulated lifecycle evidence, not native tablet acceptance. Exact head `d0a7916bf7abea87bb8f861c23ff6b241a6f8a00` hosted on both preview origins; normal title 390 × 844 touch and disposable Adventure entrance/return smoke passed. David accepted this preview and explicitly approved merge/deploy. Full protected CI and immutable deployment smoke remain pending; native tablet acceptance remains separate.


## Release review · 28 December 2026

Reviewed the cumulative reader, style and test diff against the integrated base. The existing overlay retains its original lifecycle and reader data model; heading deduplication preserves block IDs and published text, format-only thematic breaks, controls wrap without changing layout elsewhere, and semantic position flush is scoped to current reader/edition/chapter. New tests cover actual page controls, independent saves, interrupted reading and reflow without relaxing existing contracts. AGENTS.md reviewed and unchanged. No new book content or artwork was added, and no unapproved production override, schema or global state edit. Require the normal full static-six browser and compatibility gates and immutable startup smoke before merge. Record actual release evidence and root handoff in the next integration checkpoint. David separately requested lining up the next ten texts; keep that editorial plan distinct from WP07C and respect rights and existing-game completion gates.

### Qualification repair · 14:09 GMT

Exact reviewed candidate `2854952a` full CI run [52304316730](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52304316730) attempt 2 exposed an actual late-image bookmark defect (Classic Alice fourth block restored to second), plus unchanged village performance margin (181.4 ms vs existing 180 ceiling) and Coral fourth-clue timeout in shard 4. Four other shards, cross-browser, static, build and immutable smoke passed. A deterministic replay with the White Rabbit illustration delayed by 2.5 seconds reproduced the exact block drift: lazy image occupied 2 px before decode and then 794.8 px, moving the reading line from `ch01-p01-b04` to `ch01-p01-b02`. Reserve initial image width and aspect ratio from authored metadata, retain responsive max-width and contain fit. The authored illustration and all reading preferences/saves are unchanged. Regression holds actual image response across real reload, checks the fourth block before and after decode, and independent saved edition bookmarks. Local exact reviewed input files matched byte-for-byte; build, catalogue check, formatter and lint (existing warnings only), two repetitions of both reader contracts passed 4/4. No timing or performance threshold changes. Requalify full fresh candidate instead of retrying known-bad head. Separate prior main Firefly timing tests are tracked independently. David's previously accepted presentation and authorised bounded repair/release remain; native tablet acceptance still separate.


## Released · 28 December 2026

[WP07C #452](https://github.com/tametheboardgame/unicorn-valley/pull/452) merged at `f83633c5ba3fab3f31d437fdfd2163d6e65576c2` on 28 December 14:41 GMT. Candidate [52311964313](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52311964313) passed all six Chromium shards, compatibility, protected Merge Gate and independent reconciliation; [52311907412](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52311907412) immutable smoke passed. Both production hosts and [52317576715](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52317576715) startup/save/reload/Continue passed. [Main CI 52317576650](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52317576650) did **not** pass: shard 3 repeated the Firefly selector and Swift pause timing failures already observed on #451, despite a green exact candidate. This pointer records the released candidate rather than claiming main CI green. This checkpoint proposes a bounded test-only Firefly clock repair and narrow shelf layout correction; qualification required before merge. No thresholds or gameplay rules changed; World WP08A and ten-book batch remain independently owned.

All 17 titles, 29 editions, 621 chapter/page references and 316 referenced illustrations were audited; the title and Adventure entrances and return paths preserved progress in disposable browser sessions. Delayed artwork bookmark reflow fix validated deterministically. Native tablet acceptance remains separate. Small-phone shelf cards were additionally observed overlapping descriptions and progress: scoped responsive grid sizing correction proposed, 18-card local geometry probe passed at 320, 390, 700 and 800 px; two isolated regression repetitions passed. The Firefly deterministic real-input test helper previously passed six isolated executions, retains all eight ordinal/score assertions and verifies Swift pause beyond the old time limit. Combined build passed; concurrent shared-runner regression passed three of six, three tests hit their existing 60-second wall-time budget (two Firefly, one reader), not assertion failures. Candidate full fresh CI is the deciding gate, not a claim that the follow-up is green. No runtime Firefly change, threshold increase or weakened assertions. Keep both separate owners' work untouched.
