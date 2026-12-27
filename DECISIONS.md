# Durable Decisions

This file records project decisions that materially constrain future work. Detailed historical design decisions remain in the existing domain documents under `docs/`; do not duplicate their full history here.

## UV-D001 - Repository state is authoritative

Status: Accepted

Decision:

Essential project state must be recoverable from GitHub. Conversation history is working memory, not the sole source of current requirements or progress.

## UV-D002 - Existing domain documentation remains canonical

Status: Accepted

Decision:

The AI operating spine adds concise navigation and machine-readable state. It does not replace the mature game vision, systems, architecture, UX, art, release and content specifications already under `docs/`.

For R6.5, `docs/07V-R6.5-VALLEY-COMPLETENESS-BREADTH.md` remains the canonical release contract, with its named companion specifications authoritative where applicable.

## UV-D003 - Bounded work packages are the unit of autonomous execution

Status: Accepted

Decision:

Current and future substantial implementation should have a bounded file under `docs/work-packages/` containing stable ID, autonomy, dependencies, scope, non-goals, invariants, acceptance, exact technical validation and human gate.

Legacy package descriptions may remain in historical release documents; the bounded file is the concise execution hand-off for active work.

## UV-D004 - Technical validation and human acceptance are separate

Status: Accepted

Decision:

CI success does not automatically satisfy child-facing visual, playtest or product judgement. These states must be tracked independently.

## UV-D005 - Delivery mode is PR required

Status: Accepted

Decision:

Substantive work is delivered through a package branch and pull request. Existing branch conventions remain valid; new agent-led operating/infrastructure changes use `agent/` branches.

## UV-D006 - R7 remains blocked until the R6.5 human readiness gate

Status: Accepted

Decision:

Do not begin R7-WP7.1 until R6.5-WP17 explicitly confirms that the broadened valley offers enough meaningful choice for daughter-led preference evidence.

## UV-D007 - Production deployment is Red

Status: Accepted

Decision:

Agents may produce deployable builds, but production release/deployment requires explicit current authorisation.

## UV-D008 - Unicorn Valley is the autonomous-execution pilot

Status: Accepted

Decision:

Unicorn Valley is the first live project retrofitted to the AI project operating standard and is the preferred candidate for the subsequent bounded autonomous-continuation and supervised Night Shift experiments, subject to the retrofit passing fresh-agent recovery.

## UV-D009 - Landscape tablet control layout is approved implementation authority

Status: Accepted

Decision:

The four landscape-tablet concepts approved by the user on 2026-09-05 define the implementation layout for WP18C and WP18E. Their high-end 3D rendering is illustrative only; control placement, hierarchy, touch zones, screen occupation and interaction design are authoritative.

The durable specification is `docs/07AA-R6.5-WP18A-APPROVED-TABLET-UX-DIRECTION.md`.

Key constraints are:

- exploration uses lower-left movement, lower-right contextual primary action plus separate Gallop, compact top Map/Bag/Book/Settings access and a bottom-centre hint strip;
- racing uses **RUN lower-left and JUMP lower-right only**. There is no left/right steering mechanic and no separate race Gallop control. RUN must support safe press/hold, RUN + JUMP must work simultaneously, and the track centre stays clear;
- Bag uses category navigation, scrolling inventory, item details and explicit use/eat actions;
- Creator uses a large preview and progressive Main/Colours/Mane & Tail/Horn/Markings/Accessories categories;
- if implementation materially cannot follow this approved direction, stop for user input rather than silently substituting a different layout.

## UV-D010 - Whole-game audit precedes further remediation implementation

Status: Accepted scope instruction, 2026-09-08.

David requested a full analysis of the game/code, reconciliation of daughter feedback and a detailed plan for approval, including generated title art, a clearer creator, contextual-action-only visible instructions, consistent conversations/NPCs and an MP3 audio workflow. This authorises analysis and a reviewable proposal, not automatic implementation or deployment. The resulting proposal is `docs/2026-09-08-REMEDIATION-PROPOSAL.md`; its product decisions were subsequently accepted in UV-D011. Existing approved HUD/Bag/Map/Book history and the WP17/R7 gate remain intact.

## UV-D011 - Remediation plan and documentation publication approved

Status: Accepted, 2026-09-08.

David replied “I approve this” to the completed audit handoff explicitly requesting approval of the plan and authorisation to push the documentation branch/open its draft PR. All six decisions in `docs/2026-09-08-REMEDIATION-PROPOSAL.md` are accepted, including the sequence, contextual visible instructions, compact speech, progressive creator, generated title and two-folder MP3 workflow. WP19A-I are approved within their dependencies; WP19A is the next implementation package. Existing future visual acceptance, daughter replay, WP17 readiness and production gates remain. No merge or deployment is included in this publication approval.

## UV-D012 - WP19A accepted and WP18K released

Status: Accepted, 2026-09-08.

David explicitly approved WP19A closure under its documented bounded browser
qualification, merging and production deployment of PRs #159/#160, and the start
of WP18K. Main `d8f3de6f264fa5fd6e2d77d539a47f288eb50cd4` is the resulting production
baseline. This releases behaviour-preserving WP18K implementation only; WP18K
still requires separate visual-regression sign-off and is not authorised for
merge or production deployment. The approved next package after K is WP19B, not
the superseded direct WP18H exit.

## UV-D013 - Delegated overnight remediation acceptance authority

Status: Accepted, 2026-09-08.

David authorised the approved remediation roadmap to continue overnight. The
manager may accept, merge and deploy technically qualified, dependency-ready
work packages and dispatch the next approved package without routine further
David sign-off. This is delegated **manager acceptance**, not evidence of
physical human or daughter/device acceptance. WP18H's physical Galaxy Tab S8
replay and WP17's final readiness decision remain human-only; R7, unapproved
scope, purchases and unsafe/destructive actions remain prohibited. WP18K's
current correction task remains delivery-only on PR #161: the worker does not
merge, deploy production or start WP19B.

## UV-D014 - Per-package human approval restored

Status: Accepted, 2026-09-09.

David ended the overnight delegation and explicitly restored a human approval
pause at every completed work package. This supersedes UV-D013 for future
acceptance, merge, production deployment and dependency continuation while
preserving its historical record. Codex and the manager may complete bounded
WP18K correction and qualification work on PR #161, but WP18K must then stop for
David's explicit approval. No merge, production deployment, WP19B or R7 work is
authorised before that approval. WP18H's physical Galaxy Tab S8 replay and
WP17's readiness decision remain separate human-only gates.

## UV-D015 - WP18K accepted and WP19B released after production verification

Status: Accepted, 2026-09-09.

David explicitly approved WP18K after reviewing the corrected immutable preview
and authorised its merge and the start of WP19B. PR #161 merged as main
`250f0855f013f4ba54a6de4056181cf5affa0d57`; exact-head CI and contract checks
passed. Cloudflare reports a successful deployment for that merge SHA at
`https://7a667b82.unicorn-valley.pages.dev`. WP19B implementation is released
only after the production alias passes the supported isolated startup, save,
reload and Continue smoke bound to the merge SHA. UV-D014 continues to require
David's explicit approval before WP19B merge, production deployment or WP19C.


## UV-D016 - WP19B accepted and WP19C released after production verification

Status: Accepted, 2026-09-09.

David explicitly approved WP19B after playing its preview and authorised merge
and progression to WP19C. PR #162 merged as main
`c2d98ae3287cc8ab6b2548f5efbf5548b7d87979` from approved head
`fc07a52588a080260303328e65d0a4ce7267d6d7`; its three workflows passed and no
review threads were open. Cloudflare reports successful production deployment
of the merge SHA at `https://39034745.unicorn-valley.pages.dev`. WP19C begins
only after the supported isolated startup/save/reload/Continue smoke passes
against the production alias while checked out at that SHA. David also observed
that some places appear to have two layers of paths; this mild visual issue is
explicitly deferred to the final graphics-specific pass, did not block WP19B,
and is not WP19C scope. No locations or diagnosis are inferred. UV-D014 still
requires David's explicit approval before WP19C merge, production deployment or
WP19D.

## UV-D017 - David-approved WP19C creator concept supersedes the first preview

Status: Accepted implementation authority, 2026-09-09.

David rejected the first WP19C preview's alignment, text behind the unicorn,
small cycling controls and redundant renaming. He then explicitly approved the
concept committed at `docs/design/wp19c-approved-creator-concept.jpg` as the
visual target. Its inner cream/lavender/plum/gold interface, large contained
preview, pencil-only rename entry, separate Colours/Mane/Tail/Horn/Markings/
Accessories categories, direct illustrated cards, swatches and aligned footer
actions supersede UV-D009's old Main plus combined Mane & Tail creator detail.
Only supported cosmetic IDs may be depicted, using the shared appearance
renderer. This approves implementation, not merge, production deployment or
WP19D; David's finished-WP visual gate remains pending.

## UV-D018 - David's WP19C tablet layout feedback is correction authority

Status: Accepted implementation feedback, 2026-09-09.

David accepted the direction but rejected preview `cb1417d6` as finished work.
The four original tablet captures under
`docs/evidence/wp19c-david-layout-feedback/` require bounded WP19C correction:
contained grids, component-only option artwork, clear footer separation,
retirement of legacy preview/name decoration, persistent tab/selection state,
keyboard-accessible pencil renaming and repeat-entry lifecycle safety. This
does not release the visual gate or authorise merge, production or WP19D.

## UV-D019 - David's second WP19C correction expands the supported catalogue

Status: Accepted implementation feedback, 2026-09-10.

David rejected candidate `068f3f4e` after reviewing all six category captures
under `docs/evidence/wp19c-david-20260910/`. WP19C must remove generated-surface
echoes at their lifecycle owner, improve vertical rhythm and component-card
scale, use the selected body colour behind marking art, retain exactly one
adaptive accessible pencil, and polish Randomise/Reset with authored icons.
This feedback explicitly authorises one new save-compatible mane, tail and horn
and one accessory, producing six/six/six/eight actual catalogue choices while
preserving every existing ID. It does not approve merge, production or WP19D.

## UV-D020 - WP19C phone drawn-bounds correction is binding

Status: Accepted implementation feedback, 2026-09-10.

David's original Android landscape captures under
`docs/evidence/wp19c-david-phone-20260910/` and subsequent large-landscape
recheck reject the remaining fixed-scale, attachment-origin card artwork. The
creator must centre and uniformly fit complete drawn bounds inside a dedicated
card art region, fit the entire preview silhouette, and centre the final 3x2
category group on the cream panel with an explicit gap before the heading.
Screenshot inspection and final rendered-bounds regression are both required;
object-presence metadata alone is insufficient. This does not approve merge,
production or WP19D.

## UV-D021 - WP19C final-polish corrections are binding

Status: Accepted implementation feedback, 2026-09-10.

David judged candidate `fef8df2f` almost complete but explicitly withheld final
approval. WP19C must finish four bounded details: a clean tangent circular Reset
arrow; accurate, padded Flower Clip and Star Glasses artwork bounds; balanced
Body/Eye colour-row spacing; and a wider primary footer action aligned to Back
at the same reduced height and centre line with comfortable panel clearance.
Rendered phone-scale inspection is required. This does not approve merge,
production deployment or WP19D.

## UV-D022 - WP19C final action surfaces are binding

Status: Accepted implementation feedback, 2026-09-10.

David judged candidate `baa88f36` excellent but withheld finished-WP approval.
The creator action row must have one rounded face and one restrained rounded
shadow per action, without an obsolete Back layer or square scene-owned
underlay. Reset must use a complete solid tangent arrowhead that reads clearly
at native phone scale. Rendered desktop and phone evidence remains required;
this does not approve merge, production deployment or WP19D.

## UV-D023 - WP19E conversation ownership begins in the interaction coordinator

Status: Accepted implementation decision, 2026-09-11.

David explicitly released WP19E after approving WP19D. Ordinary in-world dialogue is owned by one `WorldConversationPresenter` entered through `WorldInteractionCoordinator`; it retains `DialogueSession`, registered dialogue IDs and domain effect execution, uses `InteractionModalState` for the complete lifetime, and uses the existing close-input suppression boundary. Pip and roaming-resident short speech are the first migrated routes. A transparent input surface may intercept background input, but ordinary speech must not visibly dim the world. Conversation-only story scenes are retirement targets, while races, minigames, creator flows and actual interiors remain genuine-mode exceptions.

## UV-D024 - Story House H3.11.4 accepted; Wobbly Cake is next

Status: Accepted, 2026-09-26.

David completed the final Story House play review, confirmed that the result works, and explicitly authorised the whole approved H3.11.4 implementation for production. H3.11.4 A-F is therefore human-approved. The final branch head `82dec6e91305d9eed962da46c8af52873a0e98a5` passed CI #4010, and PR #181 merged to `main` as `52069b8e36311e14276c2115f3515dfa52f2adb0`.

The accepted Story House baseline includes the walkable room and Quill, the scalable content-driven library, DOM long-form reader, independent multi-book reading persistence and preferences, demand-loaded illustration support, paged picture-book mode for *The Duck Bread Baker*, compact search/filter catalogue UX, Continue Reading and Valley Story Cards surfaces, concise catalogue copy, equal Previous/Next controls, and tap/swipe page turns. The shared interaction/HUD click-through guard introduced during closeout is also part of the accepted baseline.

The next bounded Sunbeam slice is H3.11-R2, the Wobbly Cake baking mini-game. It runs before H3.11.5 Rosehip Cottage and must preserve the H3.11-R1 Maple/Marigold dependency. This decision records acceptance and sequencing; it does not assert a production deployment result that has not been separately verified.

## UV-D025 - Fast-development CI and automatic failed-run remediation

Status: Accepted, 2026-09-26.

David explicitly restored the intended two-speed verification model after the Story House closeout exposed excessive waiting on repeated whole-game CI. Active development uses the smallest trustworthy checks for the current change: Tier 0, ownership-selected unit/browser contracts and build/performance only where relevant. Pull-request synchronisation should classify the delta since the previous PR head when available so an older high-risk change in a long-lived branch does not repeatedly force Tier 3/4 after later tiny edits.

A genuinely high-risk current delta may still escalate. After David human-approves a substantive slice, one authoritative full qualification must run on the exact approved head before merge to `main`/production. That final gate, not every iterative checkpoint, owns the complete Chromium shards and cross-browser matrix.

David also explicitly authorised automatic remediation of failed CI on status checks. When he asks “?”, “now?”, “where are we at?” or equivalent and the active run has failed, the agent must immediately inspect and fix a deterministic in-scope failure, commit/push the correction and make one sensible replacement-run check without waiting for a separate “fix it” instruction. Stop only for ambiguity, product/design choice, material scope expansion, Red/destructive action or a human gate. Repeated polling remains prohibited.



## UV-D026 - Wobbly Cake R2 accepted; Rosehip Cottage follows merge

Status: Accepted, 2026-09-27.

David completed the R2/R2A/R2B play review and explicitly accepted the Wobbly Cake mini-game as the current baseline, while noting that a future tightening/improvement pass may revisit it. The accepted implementation includes recipe measuring, touch/mouse traced stirring inside the batter, strict ordered drag-and-drop cake stacking, icing/decorating, a forgiving Wobble Score, the preserved Maple quest contract, and the explicit 1-Shimmer repeat-bake confirmation/economy loop.

This approval releases PR #183 for merge to `main` only after one exact-head full qualification passes the complete static/architecture, unit, build/performance, Chromium and cross-browser gates required by UV-D025. No dependent H3.11.5 work begins before that merge gate is complete. After merge, the next bounded slice is H3.11.5 Rosehip Cottage.

## UV-D027 - Independent mini-game platform and Just Games contract

Status: Accepted, 2026-10-03.

David explicitly separated mini-game development from the main release/area roadmap. The new programme uses the independent `MG` namespace and `MINIGAMES-ROADMAP.md`; it is not an R6.5/WP19 sub-stream.

All current and future roadmaps must obey the shared mini-game contract in `AGENTS.md`, `ACCEPTANCE.md` and `docs/architecture/MINI-GAME-PLATFORM.md`. A mini-game is authored once and uses one catalogue/session/launcher architecture for both physical world entry and the home-menu **Just Games** catalogue. A world-first game must be added to Just Games as part of the same feature. A Just-Games-first game may remain physically unplaced, but must already be world-ready so later placement adds only world presentation/interaction rather than rewriting gameplay.

`SceneManifest` remains the scene/loading authority; the mini-game catalogue must not become a competing scene registry. Just Games sessions are sandboxed by default and may not mutate normal adventure quest, world, relationship, inventory, Shimmer, collection or unlock progression. Existing historical games remain recorded under the packages that created them and are migrated to the new platform through the MG programme rather than rewriting history.

The initial platform sequence is MG-WP0 foundation, MG-WP1 existing-game migration, MG-WP2 sandbox/persistence isolation, MG-WP3 Just Games shell and MG-WP4 future-game authoring guardrails, followed by independent game improvement packages.

## UV-D028 - Rapid preview development and final-stage test reviews

Status: Accepted, 2026-10-12.

The user confirmed that feature and area development must permit many small visual/positional/content changes in a draft PR with a quickly updated playable preview URL (e.g. moving Sunbeam Village's sundial or recolouring Story House). Only the cheapest appropriate build, smoke and risk-selected checks should protect each iteration. A complete test audit, code/documentation finalisation or full Chromium/cross-browser qualification is **not** a prerequisite for every routine edit.

After the approved functional/visual baseline is frozen, the agent reviews code and architecture, reconciles documentation, then reviews the actual final diff against behavioural test contracts and ownership, updating/adding/replacing tests as necessary or explicitly justifying no change. **Only then** move to Ready for review, require the authoritative full exact-head test suite and Merge Gate, and merge when green. Later non-draft commits require fresh qualification; production deployment remains independently authorised.

ENG-WP2.2 must treat test-impact assessment as **progressive**: a provisional draft note may remain incomplete, whereas a final/non-draft review must be complete and auditable. A high-risk *current* change or broken gameplay can still trigger earlier risk-based checks. ENG-WP3 adaptive CI must preserve this two-speed contract.

## UV-D029 - Independent World, Just Games and Story House development streams

Status: Accepted, 2026-10-12.

The game evolves through three concurrently active workstreams: **Main World** (world/quest/story and basic world-first mini-games), **Just Games** (later substantive enhancements to the same canonical mini-games), and **Story House** (book titles, covers and illustrations). Use separate short-lived branches, PRs and preview URLs with one integrated `main`; the streams do not create permanent divergent game implementations.

The World origin package must register a new game in the existing catalogue and manifest with basic Just Games capability. Later Just Games refinements enhance that same scene/game logic without editing its world placement or duplicating behaviour. Story House creates per-title content independently and regenerates the shared tracked story catalogue during fresh-main integration. Shared registries, root project state and testing infrastructure remain explicit integration boundaries with a named owner; prefer non-overlapping modules and serialise any genuinely shared work.

Before any final merge, check overlapping changed files and integrate/requalify against latest `main`, particularly if another stream merged after the candidate's exact-head CI run. **Current CI guarantees exact PR head, but not freshness relative to changed main.** ENG-WP2.5 [#306](https://github.com/tametheboardgame/unicorn-valley/issues/306) owns machine enforcement and per-stream state migration. None of these governance improvements should slow ordinary draft preview iteration or weaken end-of-package test review.

See `docs/architecture/PARALLEL-DEVELOPMENT-STREAMS.md`.

## UV-D030 - Conclude adaptive shard trials and review CI health before deterioration

Status: Accepted, 2026-10-15.

The user explicitly closed ENG-WP3.3 as an evaluated decision: retain original static-six Chromium, do not merge the eight-way experiment or continue with ten/twelve shards without evidence of worthwhile end-to-end gain. Existing observability, test lifecycle/contract integrity and complete independent coverage must remain. A full green eight-way canary completed in 14m20s versus an unpaired six-manifest 14m48s, with higher Chromium runner occupancy, insufficient for activation.

**Hard preventative caveat:** monthly engineering review, recorded quarterly review (first 15 January 2027), and an immediate early assessment when 374 discovered test identities, 3/5 full clean runs at 25+ minutes, 3/10 full qualification runs requiring retry, a reproducible deterministic gate blocker, or 3/5 clean Tier 4 jobs at 15+ minutes. See `AGENTS.md`, `TESTING.md` and [CI-health review issue #320](https://github.com/tametheboardgame/unicorn-valley/issues/320). The thresholds trigger review and root-cause action, not an automatic performance optimisation, test relaxation or preview blockage.


## UV-D031 - Finish the existing game before expansion

Accepted 30 November 2026 by David. The completion baseline is the playable content on `main` at `1d8398035ec6a960a30e2b17d7ebbc2cd95fd49e`. Focus all product streams on making that game coherent, reliable and enjoyable. Reuse existing characters, quests, clues, activities and rewards to connect dangling story hooks. Preserve free exploration and optional activities.

Every lock on existing content needs a real, discoverable unlock and a persistent outcome. A closed future-area gate or sign may remain or be added to the current world when it clearly communicates a future route. Future destinations and any quest promising access to them remain deferred. Candyland and the western Glade gate are existing examples to audit for clarity.

Pause unshipped expansion, including Candyland, Crystal Checkers, the next ten Story House titles and expansion beyond the existing racing courses. Keep existing books, games, races, worlds and interiors in the completion scope. The approved follow-up permits bounded modes within existing mini-games when they meet a specific teaching, relaxed-play or challenge need. Existing Crystalarium responsive and long-play remediation can proceed through its established gates. The [progression audit](docs/work-packages/R6.5-WP19-PROGRESSION-AUDIT.md) supplies the repair backlog before integrated qualification and the existing tablet replay. Resuming expansion requires David's explicit acceptance of the current game and authorisation of the next expansion.

## UV-D032 - Complete the Valley and its four Cups

Accepted 6 December 2026 by David. [The operating roadmap](ROADMAP.md#finish-the-existing-game-before-expansion) records the current-game delivery order. UV-D031's expansion hold and explicit readiness decision remain in force. Current-game completion includes the two remaining regional Cups, one Crystal replacement course, the Valley Grand Final and Starlight Beach's explorable pier and station. This supersedes the previous requirement to finish every exploration area before starting the racing programme.

Regional Cups have four events each. Carry course records by event ID and preserve earned trophies. Completing all sixteen events unlocks the Grand Final regardless of finishing place. The final has its own finish record and winner's trophy. Use the established tablet layouts and canonical Adventure and Just Games launch contracts.

The pier and station are visitable landmarks. Signs and the map clearly identify their future service. Keep the route home through Whispering Woods. Build and unlock onward travel once its playable destinations are in scope. Retain WP19I integrated qualification, the unguided WP18H tablet replay and David's explicit WP17 acceptance before expansion.

## UV-D032 implementation checkpoint (8 December 2026)

The approved scope and unlock rules remain unchanged. The 30 November racing-priority sequence is historical, preserved in the RACE-WP0 inventory. Three regional Cups, fullscreen/movement and Beach frontage are released. David approved a bounded engineering/documentation tidy-up on 8 December before RACE-WP3.2 Beach Cup and the Grand Final. Retain all mandatory checks and existing-game scope. No expansion is authorised.

## UV-D033 - Complete the first Valley section with Candyland

Accepted direction, 10 December 2026. David approved *The Valley Lights* as the main story for this section of Unicorn Valley. Finish and polish the existing Valley and its planned close-out, including the companion, area and subarea work, Championship Village interiors, Starlight Arcade, the released mini-games and Story House checks. Deliver Candyland as the last playable destination in this section, then qualify and sign off the entire section together. Candyland has its own Sunbeam gate quest, theme-park design and product acceptance, with exact attractions and unlock timing agreed in its design package.

This changes the Candyland deferral in UV-D031 and UV-D032. The Glade's Old Garden Gate beyond the existing world, the ferry destinations and additional train destinations belong to later sections, after this section is signed off. Other deferred projects remain in their existing backlog. The [work-package sequence](docs/R6.5-VALLEY-STORY-AND-COMPLETION-ROADMAP.md#work-package-sequence) preserves WP19I technical qualification, WP18H physical-tablet replay and David's explicit WP17 section sign-off.

## UV-D034 - Everhorn game and world naming

Accepted 19 December 2026 by David. This records the naming decision and rollout plan, not a shipped rename.

| Layer | Approved name |
| --- | --- |
| Game title | Everhorn |
| World | Everhorn |
| Starting region | Unicorn Valley |
| Future region | TBD |
| Space within Unicorn Valley | Candylane |

**Candylane** is a space inside Unicorn Valley, not a separate region. Use Candylane in new player-facing work for the destination previously called Candyland in planning (UV-D033). The spelling and placement change does not alter the park's scope, unlock, delivery order or acceptance gates. The existing Valley places, Cups and Valley Grand Final keep their local identity.

### Rollout plan

1. Inventory what the player sees: title and logo, browser and install metadata, onboarding, map and Wonderbook, signs, and public project copy. Use **Everhorn** for the game or whole world, **Unicorn Valley** for the starting region, and **Candylane** for the space within it. Do not do a global find-and-replace or name an unapproved future region.
2. Apply player-facing changes in a separate branding pass. Keep the existing repository name, deployed URL, scene and content IDs, and save keys/origin unchanged unless a separate migration is approved. Preserve existing saves, progress and deep links.
3. Preview the wording and geography on desktop and tablet. Check that a new adventure and an existing save both work, the map distinguishes world from starting region, and local Valley names still read correctly. Coordinate any release with the existing work packages and use normal checks.

This decision authorises recording the plan. It does not rename the repository, change the live game, or begin expansion work.

### EH1 implementation and terminology · 23–24 December 2026

The [23 December refinement](https://github.com/tametheboardgame/unicorn-valley/pull/426) calls the starting region a **province**. Everhorn is the game and world. Unicorn Valley is its first province. Sunbeam Village, Rainbow Meadow, Crystal Brook, Whispering Woods, Starlight Beach and Candylane are areas within it. Interiors resolve through their parent area for Continue, the map and Places. Keep local titles including Champion of the Valley. No future province is named. Candylane retains the scope and gates of UV-D033.

[EH1A](docs/work-packages/EH1A-TITLE.md) shipped first on the existing host. [EH1B](docs/work-packages/EH1B-SAVE-TRANSFER.md) added explicit save transfer and recovery before WP07A. David confirmed [Everhorn](https://everhorn.pages.dev/) on 24 December. Keep the [original site](https://unicorn-valley.pages.dev/) playable for recovery. A browser keeps the two origins separate. Preserve the original, require confirmation to replace an adventure and keep repository identity, keys, scene IDs and routes stable.
