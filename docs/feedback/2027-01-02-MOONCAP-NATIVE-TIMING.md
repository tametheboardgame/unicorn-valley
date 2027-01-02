# PT43 native tablet timing follow-up

Official sixth Chromium shard1 run 53319343303, job 165125429805, artifact 18476572029: actual native touch used Root Hop and reached progress 2240 with zero hits. The later Moonfern gate (centre 2780, width 118, clearance 86) was the sole hit at progress 2721.143, its leading edge. Previous fixture centre lead 118 sampled 2661.943 (118.057 short), ran another 32ms, then jumped at 2673.783, too late to reach clearance on the leading edge. This was not the shortcut landing or next Twisting root.

Use real keyboard Space and native tablet Jump at 85 units before each obstacle's leading edge, with the same real movement, Root Hop trigger, full-course finish and zero-hit assertions. Attach actual jump progress and hit/shortcut transitions. No runtime, obstacle dimensions, jump physics, shortcut skip or reward changes. Preview test-only correction, no production release.
