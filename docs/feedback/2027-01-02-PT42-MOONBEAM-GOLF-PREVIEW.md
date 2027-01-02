# PT42 — Moonbeam Mini Golf upstairs

The six upstairs tables formerly used separate approximations which mismatched the actual turns, moving pearl, five drums, star bridges and three portal pairs. Each miniature now paints the **actual ordered course** through the game's existing `paintGreen` renderer, frozen at time zero, with the same rail, turf, obstacles, cup and tee placement. The normal world tabletop projection is shallow and the left bay courses are mirrored to face the central aisle; no new course artwork, physics, entry cost, receipts or rewards. Existing table sizes and all six course entry/exit positions stay fixed. Text labels show number, actual title and par; a floor marker does not cover the preview.

Three exclusive code-native residents, Birdie, Dimple and Caddie, appear in upstairs circulation pockets between bay entrances. They use the common existing resident appearance, portrait and Talk presentation. Their static positions, approach points and collision footprints are away from stairs and all tees. No ground floor resident IDs are reused, no exterior placement, no duplicate active residents. Camera-gated lazy rendering matches the ground floor's existing policy.

## New exact authored captions (text-only; approved voice casting deferred)
Residents alternate their two lines on repeat Talk during the visit.
- `resident:birdie`: A gentle putt is often better than a huge one. Try the Practice Green first!
- `resident:birdie`: If the shell is in your way, try banking a gentle shot off the top rail.
- `resident:dimple`: The spring drums make the ball zoom! I like seeing how many it can bounce off.
- `resident:dimple`: On Star Bridge, aim for both wooden crossings so your ball stays dry.
- `resident:caddie`: Look for the matching portal letters on the last hole. The arrow shows which way the ball will come out.
- `resident:caddie`: The moving pearl on Tide Gate leaves a gap. Take your shot when it swings away.

Source reviewed against graphics #457 f79a472b: upstairs art, playable course data and painter unchanged. No graphics-branch edits. Preserve fourth-batch ground-floor cabinet relocation when integrating (separate imports and function). Stairs/thresholds not changed.
