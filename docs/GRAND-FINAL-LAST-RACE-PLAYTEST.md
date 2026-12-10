# Disposable Grand Final Express owner playtest

DO NOT MERGE this branch. It is a temporary fixture based on RACE-WP3.3 draft PR #374, not a separate product implementation.

Open the deployed preview at `/?scene=grand-final-playtest` to initialise a fresh isolated playtest save and begin beside Moonlit Point Surf. Add `&reset=1` to deliberately start the playtest again. Subsequent ordinary visits show the title screen/Continue, retaining travel progress.

The save contains genuine canonical records for fifteen qualifying events and the first three Cup trophies. Three Beach event wins give a secure points lead, so the final event can exercise the real podium and ticket award even if the player does not finish first. Moonlit Point Surf has no seeded result. Skipper's completed quest and route flag are in the fixture; no production gates are bypassed. The Grand Final ticket and Beach trophy are absent until the real race awards them.

The preview branch uses a different storage key, including backup and schema checkpoint prefixes. The fixture, boot entry and storage change must never be merged. The proper ticket presentation lives on the product branch. No live release or production save changes are authorised.

Second owner preview: championship village and rear-facing carriage. Product base `2cc470d720afbd6262bca4f29c87ef8ecf6074f8`. The original final-race fixture is preserved without modification. This branch is disposable and must never be merged.

Third owner preview: corrected seat occlusion and animated village population. Product base `2489fdd6ac539e0c8ca64696be5242c2dc93284f`. Same isolated final-race fixture. Do not merge.

Fourth owner preview: first playable three-discipline race. Product base `aa2e982fd2eec28036d7c23fefdb02fc4c33d15a`. The final-race seed still begins at Moonlit Point Surf and uses the real ticket, station, venue and stadium gate. Alternatively `?scene=grand-final-kart` starts sandbox kart-only practice, and `?scene=grand-final-race` starts the full sandbox triathlon. These two direct routes never save Adventure records or award prizes. Temporary boot/preload entry and isolated storage namespace are not product code and must never merge.

Fifth owner preview: actual terrain variation, signed transitions, consistent surf/duck touch deck, kart hazards and immediate results. Product base `b84784bd528583bd64e8a8c40e6794a1d39cf287`. Direct sandbox triathlon and kart shortcuts retained. Never merge this branch.

Sixth owner preview: stadium start/finish, smooth regional scenery, genuine puddles, canonical name tags, reserved timer and centered restart menu. Product base `34f1f2e8609ffaf3de55157303041d3f46442464`. Direct sandbox triathlon and kart shortcuts retained, and isolated final-race seed. Never merge this branch.

Seventh owner preview: detailed painted spectators, larger finish stadium tiers, and a single contextual bottom guidance panel. Product base `70f75a4385fff372e635f5cd46c9c87397fb9cbb`. Direct sandbox triathlon and kart shortcuts retained. Never merge this branch.

Eighth owner preview: front-facing spectator portrait pass, more substantial stands, bounded rival surf trick attempts and clean crest landing boost with contextual guidance. Product base `7c96905a841529a1fc0ccf2d05c9d90feef64b21`. Direct sandbox shortcuts retained; never merge this disposable branch.

Ninth owner preview: product base `505b8874fb48776343951f9670af0d34b40abafb`. New painted rear-view kart drivers and full Valley championship ceremony. Use `?scene=grand-final-race` for the full triathlon, `?scene=grand-final-kart` for kart-only, or `?scene=grand-final-champion` for a synthetic sandbox-only first-place result and immediate ceremony visual review. The shortcut does not award prizes or mutate Adventure. Never merge these preview-only fixture changes.
