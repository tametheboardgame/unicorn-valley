---
id: ENG-WORLD-PERFORMANCE-INVESTIGATION
title: World performance investigation
status: complete
autonomy: amber
depends_on: []
parallel_safe: true
human_gate: Separate exact-head technical qualification and explicit release approval
mini_game_platform_impact: none
test_impact_stage: reviewed
test_impact_scope: Save read and recovery contracts, comparative World rendering evidence, immutable save smoke
---

# World performance investigation · 29 December 2026

**Status:** Bounded investigation and save-read repair complete, approved and released on 29 December 2026. See [ENG-WP5](ENG-WP5-PERFORMANCE-FOUNDATION.md). World artwork remains separate.

David approved the WP08A homes/lookout and WP08B visual direction, then reported some lag. Before applying that quality standard across the Valley, preserve the art, establish the actual bottlenecks and qualify a scalable rendering route. [WP08A #453](https://github.com/tametheboardgame/unicorn-valley/pull/453), [WP08B #457](https://github.com/tametheboardgame/unicorn-valley/pull/457) remain separately owned drafts. This engineering proposal changes neither.

## Comparative investigation

Tested deployed main `f5f4612b` and exact WP08B preview `f31402e4`, each in its own disposable Chromium context, viewport 800 × 1280, touch emulation, one sequential cold journey with a repeat Woods visit. Used the existing diagnostics scene entry and active exploration HUD; held ArrowRight for seven seconds after each scene settled. Instrumented WebGL texture upload calls and draw calls, save-key Storage reads/setItem and JSON.parse calls; collected existing diagnostics frame timings. No real player save, browser or hardware was accessed. These software-rendered cloud samples are **comparative diagnostics, not native-device acceptance**. Cloud frame pacing was severely slow and variable even on main. The measured upload pixel counts are aggregate call work (including allocations/refreshes), not peak resident GPU memory or network bytes; render-call counters are indicative, not a GPU timing trace.

[Raw comparative counters and six alternating microbenchmark pairs](evidence/world-performance-probe-2026-12-29.json).

| Scene | Main entry uploaded Mpix | Preview entry uploaded Mpix | Main draw calls/frame | Preview draw calls/frame |
| --- | ---: | ---: | ---: | ---: |
| Whispering Woods, first | 3.08 | 8.65 | 72.0 | 57.2 |
| Firefly Grove | 0.66 | 4.20 | 21.4 | 18.6 |
| Windmill Lookout | 0.67 | 4.49 | 18.8 | 20.0 |
| Rosehip Cottage | 0.71 | 5.18 | 22.3 | 19.7 |
| Moonflower Glade (control) | 1.37 | 1.37 | 107.8 | 104.4 |
| Whispering Woods, revisit | 0.16 | 5.72 | 71.9 | 62.3 |

The new art is not a simple increase in image download size. It is mainly runtime CanvasTexture painting, cached within a scene; most of the static art no longer requires live vector primitives inside the frame loop. Woods draw calls decreased in the observed runs. But `InteriorPainting` allocates, draws and refreshes its canvas textures at entry, then destroys them at shutdown. The warmed Woods revisit uploads 5.72 Mpix vs 0.16 Mpix on main. Other new painted locations upload roughly six to seven times more pixels on first entry. That is a credible source of transition hitches and GPU bandwidth pressure, not proof of a sustained frame-rate regression on David's actual machine. The unchanged Glade also has roughly 900 displayed/nested objects and over 100 WebGL draw calls per sampled frame, so older scenes warrant profiling too.

## Confirmed independent CPU/save-read defect

World managers call `SaveService.load()` from POST_STEP, commonly several times per frame. When a valid current schema checkpoint exists, the service first decodes and reconciles an unused primary, then decodes the preferred checkpoint and calls primary setItem on every read, even when bytes already match. On main Woods measured 24 setItem calls and 72 save JSON parse calls per frame, in Glade about 50 and 150 respectively. These are API calls rather than confirmed physical disk writes; repeated validation/reconciliation/serialisation is still real work.

The proposed narrow repair moves primary decoding after the authoritative checkpoint branch and skips the redundant write if the primary is already identical to the reconciled checkpoint. It leaves future-schema protection, differing or corrupt primary repair, migration, backup recovery, write-ahead checkpoint, cross-tab reads and normal writes untouched; it introduces no stale in-memory save cache. Tests cover unchanged reads, independent mutable results, exact parse count, suppressed repair and future primary protection. Six alternating in-memory benchmark pairs, each 2,400 loads of a 3,262-byte historical fixture after 100 warm-up loads: median baseline 467.29 ms with 2,400 writes; candidate 204.95 ms with zero writes, about 56% less time in this isolated operation. Not a 56% whole-game FPS claim.

## Sustainable next steps and acceptance

1. **Keep visual detail.** Bake deterministic static painted layers into reusable scene-local textures or pre-generated lossless/visually validated WebP atlases; load on demand. Plane/terrain, props and occlusion layers must stay distinct where the player walks behind them. Preserve authored light/clock and quest variants, collision and hitboxes.
2. **Measure revisits before retaining art.** A bounded texture budget / LRU may reduce repetitive uploads, with active-scene pins, scene shutdown release, explicit context-loss handling and no unbounded cache. A naive global texture cache is not safe: `woodFloor`'s grass paint shares its seeded RNG with later placement-scale decisions. Cached replay must preserve those decisions; isolate the deterministic layout/painting inputs first. Limit retention by decoded pixel count, not compressed WebP bytes. Prefer small reusable tiles/atlases over full-world bitmap layers.
3. **Amortise entry work.** Preload the next reachable scene's static art asynchronously only after current play is responsive; avoid eager whole-Valley boot/preload. Keep authentic clock-dependent textures refreshed only on time-state changes, and animations/interaction overlays separate from static layers.
4. **Reduce unnecessary polling.** After the bounded save-read fix is qualified, measure and migrate expensive World state synchronisation to existing save/game events or a shared frame-consistent immutable view, with explicit invalidation on real saves/reset/import/external-tab updates. Never weaken future-schema or recovery checks.
5. **Demonstrate before rollout.** Repeat matched cold startup, transition, walked route, warm revisit, day/night and repeated back-and-forth for Woods, Grove, lookout and all three cottages. Record p50/p95/p99 frame duration, long frames, transition time, texture uploads, texture lifetime/peak pixel budget, draw calls and memory after multi-visit. Separate GPU/CPU via a real device trace. Include unaffected Glade/Meadow/Brook, touch and portrait/landscape, low-power laptop and Eleanor's physical Galaxy Tab S8. Aim for sustained 60fps where feasible and stable >=30fps on target tablet, with no material regression in the existing performance guardrails; do not loosen CI budgets to hide the result. Require identical approved art, actual movement and dialog, persistence across refocus/exit, no texture leaks or unbounded re-entry. Preserve existing full exact-head Merge Gate and native human acceptance.

No change to Story House, saves/schema, progression, World art branches, production host or release authorisation. Keep the independent book batch running while World performance advances.

## Verified upload-once proof (15:24 GMT)

On the exact WP08B draft base, a conservative prototype paints its pooled canvas before registering it with Phaser instead of uploading a blank texture then refreshing. This retains scene lifetime, seeded layout, clock refresh and artwork. [Candidate commit](https://github.com/tametheboardgame/unicorn-valley/commit/ca7029f81ede8699ef102047058686a58538093f) on separate branch `agent/world-wp08b-upload-once-probe`; [comparisons and proof](https://github.com/tametheboardgame/unicorn-valley/blob/ca7029f81ede8699ef102047058686a58538093f/docs/work-packages/evidence/wp08b-upload-once-probe.md). Do not merge the branch wholesale into main; cherry-pick the narrowly scoped painter and its unit test into the compatible World package after checking the latest owner changes.

Seven exact-World paired scene captures, including all three Sunbeam homes and a Woods revisit: GPU upload-pixel work reduced **32–49%**, notably Woods revisit 5.716→2.938 Mpix. Static image geometry/object counts the same, 99.02–99.996% whole-screen pixel equality; residual animated sprites differ. Both builds, typecheck and 12 targeted unit tests passed; no page errors. Frame timings still noisy, and no physical-device or full interactive acceptance yet. No visual downgrade or production change.

## Release decision (29 December, 17:47 GMT)

David selected “Merge and deploy performance fixes”. Exact save candidate `9176b704` passed [full CI](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52552508231) on attempt 2. The two SaveService source/test blobs are included unchanged in the combined #459 release; the new integrated head must pass final protected CI and immutable smoke before release. The World prototype remains separate and physical-device acceptance of WP08 art is not inferred.

## Release checkpoint

Save-read repair released unchanged in #459 at `75ef2bcca59be16a4c2a70b4bc8d60a9823a570d`. Combined exact candidate CI, immutable candidate/production smoke and post-merge main CI passed; see [ENG-WP5 release evidence](ENG-WP5-PERFORMANCE-FOUNDATION.md#verified-release-and-integration-checkpoint--29-december-2026). Broader World optimisations, prototype adoption and physical-device acceptance remain independent; completion of this investigation does not claim those are done.
