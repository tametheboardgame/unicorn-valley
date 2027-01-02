# PT-22/25/31 — one Crystalarium entrance and reachable Cottage egg

Candidate branch starts from qualified Valley Lights `472c6db1597507601dff8495a5e73d4e1fbe63fd`. No production, new art, or media generation.

## Single playable location

- Crystal Brook's former nursery is a passive crystal garden: the five restoration stages still reflect the count of saved Adventure offerings. Its geometry and existing art remain for the graphics stream to redesign later, but there is no selectable play marker or stale progress label.
- Talking normally to Echo at Crystal Brook starts the Crystal Song as before, and makes the physical arch passable. A player who has not spoken to Echo still gets the sealed-arch guidance. The first offering is **not** awarded until the actual table inside the Grotto completes the original lesson.
- The Grotto table launches the original opening lesson (same tutorial, same Adventure board save, same quest step/discovery/open flag), then the normal full Crystalarium mode on subsequent visits. Completion returns to the Grotto, refreshing Echo's location, collider and note beacons. The three notes, chime, Grotto glow and egg hatch still require their original events.
- A legacy world board is loaded from the same Adventure save field, not moved or replaced. Existing completed offerings count toward the original first-offering migration and will not charge a second offering. Earlier already-open doors retain all existing evidence. Just Games remains a separate sandbox. Removed outdoor world launch contexts reject new writes.
- The original Grotto opening flag now records **resonance completed**, not physical doorway entry; the story service's separate predicate handles physical entry at the existing step 1. No save schema or quest step IDs are changed.

## Cottage egg

The prior raw pointer zone and independent E listener are replaced by one shared interaction target. Its 200×160 hit area covers the whole nest; the authored safe approach is used for touch/click, and the normal contextual prompt supplies the explicit keyboard action. The art, anchor, collider, inspect callback, hatch transition and save flags remain unchanged.

## Script ledger (record only after integrated freeze)

- `speakerId=resident:echo`, `kind=short`: See the arch with the golden notes? Go inside and play Crystalarium at the table. Grow and merge matching crystals, then make your first offering. I’ll meet you by the singing pool.
- `speakerId=character:pip`, `kind=short`: Go inside the Crystal Grotto in Crystal Brook. Make your first Crystalarium offering at the table, then play the song with Echo.

Old audio files and exact old-caption bindings are retained for existing catalogue integrity; the new sentences must not be aliased to stale clips. The native Echo dialogue regression explicitly verifies the current caption and that the old recording does not play, pending the integration lead's approved recast. Update it to check the new local voice when that asset is bound. The same old first-offering text also occurs in an Echo short binding: verify reachability before recasting that copy. No audio purchases or new generation in this candidate.

## Native qualification

- A fresh Crystal Song state must fail the closed arch, permit entry after normal Echo Talk, launch only at the actual Grotto table, complete the original real tutorial and offering, follow all three notes, receive one chime, reload, exit/re-enter, then use the existing egg hatch.
- A prior outdoor board save with an already completed offering and step 1 resumes without clearing the board or requiring a duplicate offering. Confirm the old nursery has no playable affordance, table migrates the first offering, repeat return/reload/re-entry, sandbox untouched.
- Cottage egg: existing canonical nest and hatch tests now exercise keyboard and click, plus a real tablet tap walking from outside interaction radius. Full integration qualification remains the lead's responsibility.
