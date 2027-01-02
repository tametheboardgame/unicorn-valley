# PT-45 — podium announcer (script and lifecycle, no new audio yet)

Base: qualified story-voice candidate `d1081fb47f384b3363b928f966becd0bf2113bbe`. The user requested an enthusiastic announcer voice on podiums. This is the code-and-script checkpoint only; none of the existing approved voices is impersonated, no provider requests, no music or finish-SFX changes, no save/reward/race balance changes.

## Actual trigger routes

- Ordinary side-on/surf races: one shared finish panel, passing the finished standings and real player placement. No announcement before player and winner have finished. Sandbox/Just Games uses the practice winning script; it does not write Adventure progress.
- Nova tutorial: the same finish panel, actual standings rather than extra intro/quest dialogue.
- Regional Cups: only the automatic trophy ceremony after the existing Cup win path (regular race or Rider Trail). Tied rank-1 winners are announced as joint champions. Historical standings boards and the ordinary solo trial clear/failed notices are silent. The existing Cup timer remains unchanged, and cancelling the panel cancels only its own speech.
- Grand Final: winning full championship uses its existing podium; the follow-up result panel must not repeat speech. Non-win results honestly show winner and placement. Kart-only practice or Just Games wins cannot claim the Adventure Champion title. No story flow or trophy eligibility changes. Diagnostic dev preview fixture uses existing page-local save and actual result rendering, no real save changes.

## Frozen script (speaker ID `resident:race-announcer`)

- win: And the winner is... you! What a spectacular finish!
- second: A huge cheer for our winner! And you take second place. Brilliant racing!
- third: A huge cheer for our winner! And you take third place. Wonderful racing!
- finish: A huge cheer for our winner! Well raced, everyone!
- cup: And the Cup winner is... you! What a magnificent championship!
- cupTie: We have joint Cup champions! A huge cheer for our winners!
- grandFinal: And the Grand Final winner is... you! Champion of the Valley!
- practiceWin: And the winner is... you! What a spectacular practice finish!

All dynamic winning NPC names, joint winners and actual placements are shown in the live result caption, but no arbitrary player name is ever included in an authored voice key. A later distinct, approved energetic sports-announcer casting can record these eight exact lines, add only corresponding exact `LEGACY_NPC_VOICE_BINDINGS` with local catalogue assets, and update the currently-unbound voice test. Until then, the exact visual caption works with no substitute audio.

One delivery attempt per actual result container; owner-scoped cancellation on destruction/shutdown, including pending asynchronous lookup. Shared audio service enforces speech enabled, mute, volume, hidden-tab and local-path checks. No retry on blocked/missing voice. Existing finish/win/soundtrack FX unaffected. The existing Grand Final ceremony layout remains available for future FD02 expansion; no bespoke visual redesign.

## Qualification

- Pure selection/placement/tie and lifecycle unit tests, including delayed cancellation, one attempt, no stale actor, practice semantics and absent exact bindings.
- Native ordinary finish and Cup board/automatic ceremony checks plus Rider Trial Cup and Grand Final real result rendering via existing developer-only finish fixture. Production builds do not expose that fixture. Native actual playback is deferred until approved recordings exist; the delivery port contract and existing audio settings tests qualify the hook, and current text-only actual routes are visible.
