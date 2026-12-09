---
id: RACE-WP3.3
title: Valley Grand Final
status: in_progress
autonomy: amber
depends_on: [RACE-WP2.1, RACE-WP3.1, RACE-WP3.2]
parallel_safe: false
human_gate: grand-final-preview-and-release
mini_game_platform_impact: changed - rainbow-run-racing
test_impact_stage: provisional
test_impact_scope: Sixteen-event qualification, ticket, station travel, three-discipline session and existing race/save/Just Games contracts; review complete implementation before release
---

# Valley Grand Final

Owner approved the Grand Final Express and continuous triathlon in [issue #373](https://github.com/tametheboardgame/unicorn-valley/issues/373) on 9 December 2026. This supersedes the single-discipline proposal under UV-D032; the approved railway service is restricted to the finale, not a general transport network. Beach release #371 and the integration checkpoint #372 are merged; base `3005b936f86a2530f8c211b2dc71c8221aecf496`. Both exact-head CI and Beach production CI passed after bounded retries; production smoke passed. Root roadmap narrative is an integration follow-up; this stream-local package and issue own the revised scope.

### A. Qualification and invitation
- Derive qualification from all sixteen canonical IDs in `RACE_HUB_CUPS`, not ownership of the four trophies or the older five-event Valley pennant. Regular race records and the canonical scored rider trail IDs have different persistence contracts; count genuine prior finishes (including non-winning finishes and trails cleared with zero sparkles where valid), including compatible older saves. Never fabricate Cup scores or reset progress.
- Grant a persistent, idempotent Grand Final Express Ticket and a one-time congratulations/invitation; add journal direction to Starlight Station and per-Cup completion guidance. Reconcile existing qualified saves on normal Adventure entry. Practice/Just Games must not grant the ticket. Do not require a perfect trail or trophy.
- Use a distinct registered ticket item, compatible world flag and existing save APIs. Ticket is a reusable entitlement, not consumed on boarding. Handle storage failure/reload without duplicate grants.

### B. Starlight Station / Grand Final Express
- Reuse the physical Starlight Beach through-station (`StarlightBeachScene.createTransportTargets`, `BeachTransportArt.createStation`, existing collision and roof reveal). Before qualification retain NO SERVICES YET, closed transport and safe platform boundaries. Once qualified, board reads GRAND FINAL EXPRESS / Platform 1, a purpose-built teal/cream Unicorn Valley Rail train arrives, and the same resident/racing cast is present on the platform with short dialogue. Explicit accessible Board train action, never walk onto the track.
- A short scenic train sequence featuring the four regional landscapes, carriage interior and familiar racers; reduced-motion/static alternative and skip on repeat journeys. No timetable. Arrival saves a safe venue checkpoint; return train leads to Starlight Station approach. No general rail network, ferry, arcade or other destinations.

### C. Grand Final festival venue
- Compact authored destination: arrival platform, paddock, cheering spectators, trophy display and one start gate. Real walkable navigation, clear collision/interaction targets, painted player-scale racers and existing ambient music conventions. Keep venue and train assets lazy; preserve existing startup budgets. Continue, leave, revisit, return and replay must always work.

### D. Kart prototype — owner playtest gate
- Independent pure deterministic kart simulation + forward-facing pseudo-3D road rendering, inspired by accessible arcade kart racing/OutRun, not a reskinned side-scroller. Personalised karts, automatic acceleration, steering through sweeping bends, boost strips, soft recoverable off-road/collision slowdown. Four racers including player, readable name/position cues. No weapons or mandatory drifting. Large touch steering controls, keyboard, reduced motion, pause/replay/rotation and safe teardown.
- Deliver a separate preview-only practice prototype to David before full integration; no Adventure writes or production bypass. Establish pure simulation and browser control tests first.

### E. Continuous Grand Final
- Target approximately 3–5 minutes initially, tunable after physical tablet feedback. Gallop through meadow, crystal and woodland terrain using familiar jumps/boosts; surf continuous rolling waves using the released surf solver; transition into the forward-facing kart Grand Prix and stadium finish.
- Use a single finale session, canonical cast and monotonic race clock. Each racer crosses segment boundaries independently; carry genuine time gaps and positions, with no global countdown/reset or fake redistribution. Only the player's presentation changes at their transition. Keep a clear three-stage progress display and short control cue; no intermediate results or save rewards. Reuse land/surf physics and their input adapters; add narrowly scoped orchestration rather than destabilising ordinary regional races.
- Define transition semantics, pause/abort/replay, clean input handoff (no stuck keys/touches), and deterministic finish ordering including rivals ahead/behind. Finish commits one final result atomically, preserving previous best and Cup records; interrupted attempt must not confer completion. No need to persist an in-flight physics simulation; Continue returns to a safe venue checkpoint.

### F. Celebration and return
- Any finishing place earns a permanent Grand Final completion record; first place awards one distinctive displayable Valley Grand Champion Trophy combining regional motifs, idempotent on replay. Spectacular podium, confetti/fireworks and celebration, respecting reduced motion. Familiar racers on actual finishing podium; friendly completion acknowledgement even without first place. Replay from venue or return train to Beach, with safe persistence and no changes to earlier awards.

### G. Qualification
- Unit contracts for exactly sixteen distinct events, missing one, zero valid trail score, old saves, duplicate ticket, practice isolation, train gating, segment timing/order, kart steering/curvature/boost/recovery, trophy and result idempotence.
- Browser journeys for locked/qualified station, ticket invitation, board train, skip, arrival, safe Continue, travel back, all disciplines and real control transitions, all finishing places, replay, save/reload and touch layout/rotation. Retain all existing Beach closed-transport, race, rider, Cup, save and Just Games contracts. Review test ownership and startup performance for new lazy scenes and assets.
- Independent draft previews A–C, D, then E–F; owner feedback at meaningful milestones. Final owner acceptance, exact-head full CI, automatic immutable smoke and authorised production merge under project rules.

## First implementation checkpoint

Qualification is derived from the canonical four-Cup event catalogue, not trophies or the legacy five-event pennant. Regular best times and valid persisted Cup score rows count as evidence; genuine cleared rider trails may have zero sparkles. The pure invitation function grants a single registered return ticket and world flag only in Adventure, and is called within the existing race, tutorial and rider result save transactions. Existing save shape, regional rewards and practice isolation remain unchanged. Added focused qualification tests for each missing event, no trophies, valid score-only legacy results, old pennant, idempotence and practice isolation. Hosted verification is required. The invitation cutscene, journal, reconciliation of already-qualified saves at Adventure entry, actual departure board, train and venue are not yet implemented. Do not advertise a playable train preview until these are connected. Next implement station gating and visual arrival, then safe venue travel and return.

## First railway/venue implementation checkpoint

Connect the existing station to the actual saved sixteen-event entitlement, retaining the closed transport contracts and physical track fence. Already-qualified Adventure saves receive the ticket when entering Starlight Beach. The board changes to Grand Final Express/Platform 1; a teal/cream train arrives and the three established racers can be approached and spoken to. Explicit boarding starts the manifest-owned lazy carriage journey through four landscapes. Arrival validates the actual save and commits the destination checkpoint before scene transition; return uses the same reusable ticket, and failed arrivals remain retryable without consuming it. Reduced Motion and subsequent journeys can skip; cancellation preserves the departure location. The festival venue uses shared walkable runtime and interaction coordinator, with a single future triathlon gate and a return train. Register both scenes and Continue identity; retain startup order and existing Beach transport. This is a provisional first railway/venue pass, not a completed race, not yet browser-qualified; invitation cutscene and journal, real triathlon launch and kart work remain.

### Railway validation follow-up

First railway candidate c9b7c60 deployed successfully but hosted Tier 0 rejected five formatting files. Applied the exact formatter-remediation artifact in 7df9840; the subsequent validation is not yet established. Added direct qualification/arrival unit contracts and a browser journey that seeds genuine existing Cup finishes without trophies, verifies the new ticket and service, boards via the normal interaction, checks the outbound save checkpoint and Continue, skips the return journey, and verifies unchanged Cup records and ticket quantity. Also restore the retry button's backing plate on failed arrivals. No mandatory test exclusions or progression shortcuts. Pending hosted static, unit, build/performance and browser verification; invitation/journal and playable triathlon remain outstanding.

### Owner playtest request: final Cup invitation

The final regional Cup podium now presents the newly saved Grand Final Express return ticket, with Platform 1 and Starlight Station guidance. The invitation is driven by the actual first successful ticket grant, not merely ownership; a repeat ceremony does not manufacture another award. Regular race and rider finish messages also acknowledge the new entitlement when no Cup trophy is awarded. A separate disposable preview branch will seed fifteen finished events and three prior Cup wins, leave Moonlit Point Surf unplayed and use the normal race launch, save, ceremony and station gates. No fixture or preview save override will be merged with this product branch. Latest hosted static and units on de3600a passed; build succeeded but performance budget failed (initial graph 560.3 KiB gzip versus 560 KiB; 114 JS chunks versus 112). Resolve through architecture/performance work before release, not by changing budgets to hide the regression.

### Owner spectacle revision (9 December 2026)

Accepted the first journey flow, not its presentation. Replace full side-on unicorns in the carriage with large painted rear head/neck/mane layers, foreground upholstery and layered scenery. Rebuild the venue as a 1920 × 1520 championship village, southern train station, northern stadium, central monumental gold/crystal trophy, welcome hall, cafe, athletes clubhouse and inspectable Unicart showroom. Sixteen additional visitors (including four visiting champions) plus the three familiar competitors; they are atmosphere/dialogue, not extra implemented race opponents. Showroom is display-only before victory, no purchases or currency transactions. Owner approved winner earns a Unicart after the finale, then customisation/free-driving as follow-on work; do not grant one before a real final win. No kart engine or ownership/customisation/drive implementation in this pass. Preserve all ticket, ceremony, real event completion, arrival and return contracts. Previous candidate de3600a passed 63 targeted browser tests including actual station journey and Continue; 8822652 static, unit and targeted browser passed, performance budget remains open. Fresh owner preview from a disposable isolated final-race fixture branch only.

The follow-up aligns the monument base with its solid collision footprint, protects the showroom display, positions the railway entirely south of the usable platform, labels the three display cars, and adds a pure navigation contract for every principal landmark. Hosted verification is pending.

### Owner carriage and population refinement

Owner accepted the revised rear carriage perspective and village layout. Prevent painted passenger shoulders leaking below the seat backs by cropping both rear layers at the upholstery boundary and adding a continuous opaque foreground at depth 3.2. Seat backs remain above that layer, with labels and controls above the foreground. Replace static village cast with nineteen individually phased, three-frame walking routines. Their interaction anchors and name tags follow the actual sprite; they pause near the player and during dialogue. Peripheral trees now have solid footprints and world-sorted canopies, with flower beds moved off the main walkways. All nineteen complete patrol circuits were sampled at 4 px spacing against the authored map with 42 px clearance before commit; the same regression contract is added to the village unit tests. Previous spectacle candidate's static gate failed formatting, not gameplay; final formatting and the existing performance budgets remain release blockers. Keep the seeded final-race preview isolated.

### Owner acceptance and race implementation foundation

On 9 December the owner accepted the train and busy championship village for now, deferring remaining visual tuning in favour of the actual Grand Final. Begin the planned kart playtest and continuous race work. Introduce the independent arcade kart model (automatic acceleration, continuous curves, lateral steering, verge recovery, boost pads, soft proximity slowdown and shared road projection), and a pure per-racer three-discipline state machine with a common monotonic clock. Land and surfing reuse the released RaceRun / SurfRacePhysics solvers; an individual rival may be on a later discipline while the player is still racing the previous one. The surf entry samples the common wave clock. Initial distances 27,000 / 25,000 / 28,000 are tunable after playtest. Add focused deterministic simulation contracts. The pure state foundation has no Adventure writes and is not yet a playable scene. Next render the kart practice and continuous race preview. Prior presentation head Cloudflare passed, static gate failed formatting; release still requires formatting, performance and all other mandatory qualification.
