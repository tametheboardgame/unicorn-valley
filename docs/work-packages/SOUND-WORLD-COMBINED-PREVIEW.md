# Everhorn combined World and sound preview

**Owner decision (1 January 2027):** Keep the accepted sound preview out of production while the full World graphics upgrade proceeds. Develop and listen on a copy of the latest World art, then qualify one combined release. No production change is authorised by this document.

## Integration snapshots

- Graphics: WP08B #457 at `1ba4574fab549261e89bb240d1870a1c6af37330` includes WP08A #453 at `53ef0f1d275af4b2e82e2e12a693ba165796f23a`.
- Sound: SOUND-02–04 #476 at `25c5b76ab4a951e12dfafecf086990d1a78b14fa`, with the owner's accepted sustained crystal resonance.
- Live baseline: `d55b09be20498f00a9ccac308e08be0aaa60fb42`, approved SOUND-01 and current Story House remain live.
- Common ancestor: `cd53762fcba41637513f64201dd704856dd32d91`.

Use an independent combined preview branch and keep the original two workstreams open and independently reviewable. Incorporate later graphics snapshots by normal three-way merge (never replace the graphics branch with a stale audio copy); record each exact source head. No force pushes, main changes, or merge of the preview-only component PRs. Resolve shared-path conflicts preserving both validated behaviour and new visuals. The initial merge reconciles the Grotto's new artwork and note reward-audio guard, and the shared chunk rule for both scene lifecycle and Crystal Brook spatial map. All previously approved audio remains.

Continue movement/environment and mini-game audio in the combined candidate, and test actual World and Just Games entries without changing rewards, saves, scene/quest progression, tuned Crystalarium and Pier Pulse rhythm. Use local authored original assets only under existing confirmed provider allowances, no purchases/overage, no automatic retry charges. Independent Story House releases can continue on main; refresh their tip into the combined branch before publishing. Test native device views, real route audio/visuals, timing, saves, performance and protected full CI on one exact final tree. The owner must approve the combined release separately. 
