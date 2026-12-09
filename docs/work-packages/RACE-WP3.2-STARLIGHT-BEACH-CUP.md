---
id: RACE-WP3.2
title: Starlight Beach Cup
status: complete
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

- Owner revised the event format on 8 December: exactly two standard land races and two surfing races, no rider trail. Preserve Shoreline Surge as the first land race and its original ID, Skipper quest and records. Provisional additional event names: Star Dunes Dash (land), Tide Pool Surf (gentler waves), Moonlit Point Surf (more demanding waves). All four are competitive races, not sparkle-counting trials.
- Build a visually distinct sandcastle/sand-sculpture trophy on a solid, non-walkable pedestal. Keep the existing sandcastle entrance and single four-gate hub. Use shell and coastal details; clearly distinguish the sand and surf gates.
- Owner clarified on 9 December: surfing must be a fundamentally different physics-driven race inspired by Hill Climb Racing, not hurdles with water artwork. Generate continuous travelling wave terrain of varying amplitudes and lengths; surfboards follow its slope, gain/lose momentum, leave the crest naturally or jump on command, perform an optional airborne trick and receive a boost only on a completed landing. Use the same water field for contact and rendering, with gentle recovery from incomplete tricks and no drowning. Shared Cup scoring, result/return and save contracts remain. Use familiar tablet surf/jump controls plus a separate trick button; essential wave motion remains visible.
- Retain established Cup standards: four gates in one hub, combined standings, visually distinct trophy, winner podium, return to the previous gate, ambient hub music, racing music only in races, responsive tablet controls and replayability.
- Preserve existing saves, trophies, quest flags, player appearance and Adventure/Just Games isolation. Validate unlocks, finishes, score and trophy persistence, returns, Continue and real keyboard/touch journeys.
- Require full test-impact review, mandatory CI and immutable deployment smoke, owner visual acceptance and release authorisation.

## Non-goals

Do not open rail, ferry or arcade, introduce new areas or standalone games, or implement the Valley Grand Final here. The finale follows the four-Cup baseline. Broader tablet replay remains a current-game exit gate.

## Handoff test-impact review

This integration checkpoint introduces the bounded plan only, not Cup gameplay. Retain the existing Beach, race hub, return, save and Just Games contracts. Review implementation-specific test changes again on the Cup feature PR before release.

## Initial implementation checkpoint (8 December 2026)

Automation PR #370 merged at `aa6574c74723bca49281b605c396090046ab878c` after full CI 48131750119 and automatic candidate smoke 48131750198 passed. Cloudflare confirmed production deployment; automatic production smoke 48144113327 and main CI 48144113459 were still running when the independent Beach draft was started. The stream-local draft contains the initial authored land/surf course data and a deterministic wave height function with unit contracts. These are deliberately not registered as playable courses yet. Next connect the new wave obstacles to the existing side-on simulation and rendering using a shared clock, then connect all four gates, scoreboard, sand-sculpture trophy, podium, returns, inventory and Just Games variants. The new race identities are provisional until this preview is reviewed. Keep existing scene and save contracts and performance budgets. No playable preview or test pass is claimed by this checkpoint; hosted CI required.

## Shared surfing mechanics implementation

The initial course data now conforms to the regular race contract: surf courses declare a surface and moving wave obstacles with per-wave profiles. The player and rival simulation samples the same deterministic crest from their clamped race clock; landing short applies the existing recoverable slowdown. The existing side-on scene has surface-specific board presentation and redraws wave crests from that simulation state. The player and rival appearance and normal race sizes are preserved. Unit contracts distinguish clearing a low wave from hitting the same wave at high tide and check clamped time. The new courses are still deliberately unregistered until gates, catalogue and separate reward/score identities are connected. Hosted validation remains required; no playable preview is claimed.

## Four-gate playable draft integration

Registered Star Dunes Dash, Tide Pool Surf and Moonlit Point Surf in the canonical race catalogue and course engine, alongside the unchanged Shoreline Surge ID. The four gates use Skipper's existing unlock flag, and each returns to its own approach. The Beach Cup standings use four competitive race results; existing best times remain intact and do not fabricate old finishing orders. New event-specific ribbon/rosette IDs and the sandcastle trophy use the existing save/inventory and winner ceremony. The hub has a solid pedestal collider, sand sculpture, land/surf gate distinctions and a records board. Surf art has a water horizon, curved rising/falling crests and a board under each unicorn; the shared simulation determines collision height and recoverable slowdown. Added real browser journeys for both surfing events (gate entry, moving crest, keyboard movement and jump, board position, result, Cup points, return). Hosted static/architecture/typecheck passed at 8a2623a; formatter correction applied. Current draft must pass hosted unit/build/performance and browser validation before owner preview acceptance. No changes to main or branch protection.

## Temporary owner playtest shortcut

The owner requested access to all four races without completing Skipper's quest. On a Cloudflare preview hostname only, `?scene=beach-race-hub&diagnostics=1` opens the lazy Beach Cup hub and bypasses the quest prerequisite for the gates and Cup board. It does not set the quest flag or change normal production or non-preview navigation. The shortcut is temporary and must be removed before final qualification/merge. Existing normal Skipper progression and browser contracts remain intact; a focused URL-policy unit contract was added. Applied the exact one-hunk formatter remediation from run 48156156361 (all other Tier 0 checks passed).

## Owner-feedback redesign: continuous-wave surfing (9 December 2026)

Supersedes the previous moving-hurdle prototype. Source includes a separate pure surf motion solver and travelling water field, with momentum, slope-following board angle, curvature-driven automatic take-off, optional jump and T/touch trick, gravity and water contact, landing-gated speed boost and gentle incomplete-trick recovery. Land physics is unchanged; all four racers use the same surf solver and time field. Art renders continuous filled wave lanes, moving foam and floating start/finish buoys; no hurdle or land boost-pad rendering in surf. Tide Pool has smaller swells; Moonlit Point has larger and faster overlapping waves. Shared RaceScene shell remains for countdown, result, save, accessibility and returns. Historical course IDs and existing records retained; no new persisted trick score or Cup scoring rule.

Prior draft 2806fb9: static/unit/build/performance passed, both old surfing browser journeys passed; targeted CI 48158420441 had three regressions. Restored original land HUD title, retained historical Just Games variant order (append the three additions), and amended the all-course cast contract to require full-size surf idle/jump frames and board rather than land gallop frames for surf. New deterministic tests cover moving terrain and slope, contact, natural take-off and landing, trick boost, no hurdles and clamped time; amended real browser journeys cover both surf events and landed trick. Fresh exact-head validation and visual owner acceptance required. Preview-only Skipper bypass retained until acceptance, then remove before merge.


## Owner preview polish (9 December 2026)

Owner confirmed the new physics direction and requested more responsive jumps, visibly rolling water, a separate accessible Trick button, surf-specific wording and removal of the blurred button highlight. Increased travel speed and animated drifting whitecaps/water highlights; shared contact surface remains authoritative. Manual jumps have a stronger lift, a bounded pre-landing buffer and a brief grace period after natural crest take-off. Tablet/phone surfing uses its own three-button HTML touch deck and hides all duplicate canvas Trick visuals and hit targets. Land controls and wording are unchanged. Added slope, buffered landing and crest-grace unit contracts and real tablet touch coverage. Tuning and physical device acceptance remain open; exact-head CI is required before merge.

## Owner-approved surf feel and hub polish (9 December 2026)

Owner accepted the surf preview and sandcastle trophy. Remove the redundant rear wall title, relocate the records interaction to a freestanding timber noticeboard on the left (solid footprint, reachable approach), and add Shellby, a named conversational Beach Cup host on the right. Keep all four gates, race-return coordinates, plinth, scoring overlay, unlock state and surf tuning unchanged. The prior draft 1d5d90b passed all seven Beach Cup unit contracts, static, build/performance and whole-game smoke; the full unit gate failed because the new finisher ribbons and podium rosettes were missing cottage decoration profiles. Add all six profiles with the existing Starlight placement conventions. The new hub browser contract exercises the real board and Shellby interaction. Fresh validation, visual hub acceptance and removal of the preview bypass remain required before merge.

### Hub visual refinement

Owner requested player-scale Shellby and clear trophy identification after reviewing the physical board layout. Increased Shellby's display dimensions from 138 × 92 to 174 × 116, preserving aspect ratio and feet anchor; raised her name tag. Fitted a cream and timber plaque reading Starlight Beach Cup / CUP TROPHY to the original pedestal face without changing its collision footprint or the sculpture. Added the plaque identity and position to the existing hub journey and applied the exact formatting remediation from CI 48261029522. Previous preview deployment was verified; its static gate failed on formatting alone, so fresh checks remain required.

### Beach land race grounding

Owner reported Nova appearing suspended behind the sand track. The prior rear edge was 19 pixels behind the player anchor, while Nova's lane is 34 pixels behind. Widened the two Beach land surfaces to span groundY - 56 through groundY + 82, moved the rim lines to their new edges, and added individual lane-aligned NPC ground shadows (smaller and fainter during real jumps). The Shoreline decorative foreground now starts beyond the widened track. Keep racer lane offsets, speed, jumps, obstacle logic, surf rendering and other courses unchanged. Extended the existing real Shoreline browser journey to check the visible track and all rival shadows. Owner visual acceptance and exact-head validation remain outstanding.

## Final review and release qualification (9 December 2026)

David accepted the surf, hub and land changes and authorised merge and production deployment. Reviewed the cumulative runtime, content, save, catalogue, interaction, rendering and browser-contract changes; preserved the existing shared race/session APIs, all prior course IDs, progression and existing trophy/record data. Removed the temporary direct Beach Cup preview route and all quest-bypass logic; the normal Skipper prerequisite is authoritative again. The former preview URL no longer opens the hub. The board remains viewable while races are locked. Replaced the temporary URL-policy unit contract with four-event locked/unlocked coverage. The hub journey observes the visible noticeboard, separately checks its hidden solid footprint, validates the plaque and Shellby's size and portrait, opens all four standings, completes Star Dunes Dash and verifies its gate return and saved Cup score. Existing Shoreline quest/return/reload, both surf journeys and painted cast checks remain; the tablet test observes the actual HTML controls rather than waiting on the intentionally hidden canvas target and asserts a positive landed trick count. Beach land grounding is checked for both courses. Registered the Beach journey in racing ownership and mapped hub/location/mobile-control sources to racing regression coverage. No skipped tests or protection changes. The catalogue overlaps the older dormant Pond Leap draft #289; this PR owns the racing additions and #289 must refresh from the integrated main before its later qualification. Current main still equals the branch base. Previous draft c2c59fa passed static, full unit, build/performance and Cloudflare; targeted browser work was still running at final review. Final full exact-head CI and automatic immutable candidate smoke must both pass before merge, then verify production deployment and smoke. Root integration summaries remain owned by the post-merge checkpoint; next package is Valley Grand Final. Physical device breadth remains part of the integrated readiness gate.

### Qualification correction

Review-ready CI 48266111910 failed Tier 0 on one formatter hunk in the Beach hub browser contract and WP2.1's stale legacy-unowned baseline entry for the now-mapped Beach browser spec. All other Tier 0 checks passed, including typecheck and final test-impact review. Applied the exact formatter patch and removed only that obsolete debt entry, retaining the existing inventory assertions and new racing ownership. Automatic immutable smoke 48266111881 passed on f18eded; the corrected head requires a fresh full CI and candidate smoke before merge.

### Full browser qualification correction

CI 48268544267 passed Tier 0, unit, build/performance, whole-game smoke, cross-browser compatibility and the immutable candidate smoke. Shard 6 passed the full Beach core spec, including the four race journeys, physical board and Shellby, both surf races and tablet controls; shard 4 passed the full-size cast contract. Shard 3 failed the existing Beach Cup gait route: its test-only start (210, 525) is inside the new records-board collider (137–353, 505–535). Move the walking and galloping route to the unobstructed southern aisle at y=590, retaining the original 310-pixel distance and all gait, speed, travel and destination assertions. No game collision or navigation changes and no test exclusions. Four shards passed; shard 1 was still running when this correction was prepared. Requalify the corrected exact head before merge.

## Released implementation and authoritative qualification

[PR #371](https://github.com/tametheboardgame/unicorn-valley/pull/371) merged at `89632d03af53b692d4543d868af57cd18592f05d` at 10:53 GMT on 9 December 2026 after owner acceptance and release approval. [Exact-head CI #48273883960](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48273883960), attempt 2, passed on `0f530ff5e1fba90318c150cf0f9bbba7840f3bf0` with all six Chromium shards, cross-browser compatibility, whole-game smoke, static/unit/build/performance, evidence reconciliation and Merge Gate. The bounded failed-job retry resolved the Tide Pool wave-animation and WebKit landscape timeouts without changing code or assertions. [Automatic candidate smoke #48273855646](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48273855646) passed against the exact candidate. Cloudflare confirmed successful [production deployment](https://ab837b76.unicorn-valley.pages.dev/) of the merge SHA. [Automatic production smoke #48285762795](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48285762795) and [main CI #48285762577](https://github.com/tametheboardgame/unicorn-valley/actions/runs/48285762577) were running at the recorded handoff. Broader physical device and end-to-end acceptance remain separate existing-game exit gates.

All four regional Cups are now released. The owner-approved Beach scope is complete, including the land and continuous-wave surf races, unique trophy, Shellby, board, progression and saved results. The temporary preview bypass is absent from the released head. Pond Leap draft #289 must refresh the shared catalogue against current main before qualification. The next bounded package is [RACE-WP3.3 Valley Grand Final](RACE-WP3.3-VALLEY-GRAND-FINAL.md).
