# R6 and R6.5 Performance and Loading Budgets

This note records the concrete guardrails introduced by R6-WP6.7 and the approved R6.5 breadth-phase recalibration. `docs/07-WORK-PACKAGES.md` remains authoritative for package scope.

## ENG-WP4 startup trial · 15 December 2026

The current policy in [performancePolicy.mjs](../scripts/performance/performancePolicy.mjs) supersedes the historical R6 and WP15 limits below. It caps entry JavaScript at 520 KiB raw, the initial graph at 560 KiB gzip, any lazy chunk at 32 KiB gzip and total JavaScript chunks at 112. Keep diagnostics on demand and material duplicate checks enabled.

The game selects Arcade physics in [gameConfig.ts](../src/game/config/gameConfig.ts). No game source calls Matter. Resolve bare Phaser imports to the packaged Arcade build supplied by the same pinned Phaser 4.2.1 installation. Keep the existing named vendor chunk and the same eager and deferred scenes. No feature has moved onto the first interaction. Recheck the distribution path, physics requirements, default import and browser matrix on engine upgrades. If Matter becomes necessary or a platform regresses, revert the Vite configuration and remove the adapter, rebuild, then check all budgets again.

Measured using the same dependency installation, production manifest build and `npm run perf:budget` on main `452c7622` and the candidate.

| Metric | Main | Arcade build |
| --- | ---: | ---: |
| Phaser gzip, bytes | 355,968 | 322,417 |
| Initial gzip, bytes | 572,012 | 538,743 |
| Entry raw, bytes | 491,599 | 491,613 |
| Largest deferred gzip, bytes | 31,218 | 31,217 |
| Initial / total JS chunks | 10 / 108 | 10 / 108 |
| Total JS gzip, KiB | 990.6 | 958.1 |

Both manifests have the same ten initial chunk names and 60 dynamic entries. StarlightArcadeScene stays outside the initial graph.

A direct alias converted the CommonJS export in individual scenes. The [adapter](../phaser-arcade.mjs) converts it once inside the vendor chunk. Comparing built JavaScript after removing eight-character JS and CSS fingerprints, 46 of 108 files matched main with the direct alias and 101 matched with the adapter, including the Arcade scene.

The direct alias had a 114 ms longer median cold door-to-interior time in four local pairs. A six-pair recheck with ports reversed and an in-page player-ready marker measured a 40 ms gap. Neither observation establishes a cause. The direct alias was discarded. Confirm a single fingerprinted Phaser vendor URL on the Glade journey in `r6-wp6.9-browser-deployment.spec.ts`. Keep the full browser matrix for release.

### Local tablet measurements

Run both builds through Vite preview with the immutable cache header from `public/_headers` for /assets/. Alternate which build runs first over four pairs. Use pinned headless Chromium on Linux with software WebGL, 1024 × 768 touch, one fresh context per build per pair, then navigate again in the same context. Seed an existing Beach profile on each navigation. Use diagnostics to find the Continue control, click it, wait for the Beach player and position the player outside the Arcade door. Hold Up to enter. Measure time from Left keydown to the first animation frame with over one pixel of leftward movement. Take the 95th percentile over the next 24 frame intervals. The input measurement uses a keyboard on a touch profile. For Arcade entry, time Up keydown to the first animation frame with an active Arcade player body. This includes travel from the door and scene activation.

Medians in milliseconds. Title covers navigation start to the visible Continue target. Continue ends at the Beach player. Those columns include automation overhead. Arcade entry and motion use in-page timestamps.

| Build and cache | Title | Continue | Arcade | First motion | Frame p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Main, cold | 756 | 942 | 1,254 | 62.0 | 50.1 |
| Arcade build, cold | 797 | 955 | 1,210 | 56.3 | 50.1 |
| Main, warm | 641 | 913 | 1,027 | 50.8 | 50.1 |
| Arcade build, warm | 619 | 929 | 1,013 | 50.9 | 50.1 |

Every cold navigation reported 83 JavaScript resources and no cached scripts. All 82 repeat requests had zero transfer size on each warm navigation. Both builds requested one Phaser URL. Four local pairs cannot establish a latency improvement on a physical tablet. The measured saving is 33,269 bytes of initial gzip. Keep the existing frame budgets, Continue and transition checks. Repeat on a physical tablet before acceptance.

A separate trace of main and the discarded direct alias under ordinary Vite cache revalidation recorded eleven Chromium `Decode Image` events per visit. Median summed decode time was 82.3 and 86.8 ms cold, 75.7 and 74.7 ms on repeat visits, respectively. Events may overlap. No image changes or decode savings are claimed.

## Historical R6 asset and preload review

At the original R6 review, the favicon was the only public file. The project now includes artwork, audio and Story House media. Check the request waterfall and decoding work as well as JavaScript when investigating slow entry. Keep large media with the smallest owning scene or region.

## Build strategy

- Phaser is emitted as a named vendor chunk so the large, stable engine payload can remain browser-cached when game code changes.
- Browser diagnostics are dynamically imported only for `?diagnostics=1`, keeping test-only inspection code out of the normal initial application path.
- The browser regression suite runs against `vite preview` of the production build instead of the development server.
- `npm run perf:budget` runs after every production build in CI and in the combined validation script.
- The exact PR head must also complete its Cloudflare Pages preview check before merge; a stale or in-progress Pages check is treated as a deployment blocker rather than being inferred from local/CI success.

## R6 reference baseline

The original R6 guardrails were based on the measured R6-WP6.7 production build: approximately 504 kB application code, 1,375 kB Phaser, 2.3 kB on-demand diagnostics and 492 kB total gzip.

The original all-JavaScript ceilings were:

- 2,050 KiB raw;
- 560 KiB gzip.

Those values remain the R6 reference baseline. CI should continue to report when the current production build exceeds them so growth remains visible.

## Historical R6.5 breadth-phase recalibration

R6.5 deliberately adds substantial production content across existing regions before its final performance/load reconciliation in R6.5-WP16. WP6 still fitted the R6 total-JavaScript ceiling; WP7 first crossed the raw ceiling by approximately 1.9 KiB, and the WP5-WP8 stack measured approximately 2,075.8 KiB raw / 565.7 KiB gzip. Entry and largest-chunk limits remained healthy.

That evidence shows the old total-JavaScript ceiling is being crossed by cumulative approved breadth content rather than a single accidental bundle regression. On 2026-09-03 the R6.5 performance policy was therefore explicitly recalibrated rather than silently weakened.

Hard CI limits through R6.5-WP15 are:

- application entry chunk: at most 520 KiB raw;
- largest JavaScript chunk: at most 1,800 KiB raw;
- all JavaScript R6.5 safety envelope: at most 2,400 KiB raw;
- all JavaScript R6.5 safety envelope: at most 650 KiB gzip;
- Phaser must remain isolated in a named chunk;
- BrowserDiagnostics must remain a separate on-demand chunk and must not be referenced by initial HTML.

The 2,400/650 KiB values are bounded interim safety ceilings, not new target sizes. They provide roughly 17% total-JavaScript headroom over the old R6 ceiling for the explicitly approved breadth release while preserving a hard tripwire against uncontrolled growth.

The old 2,050/560 KiB R6 figures remain visible as reference metrics. Crossing the reference is expected during R6.5 and must be explained by production content; crossing the R6.5 safety envelope remains a blocking CI failure.

No further increase to the R6.5 safety envelope is permitted before R6.5-WP16 without a new explicit Amber decision.

R6.5-WP16 must perform the full larger-content performance/load review, including bundle composition, code splitting/dynamic loading opportunities, runtime profiling and browser regression. It must either reduce/repartition the completed content set or establish the final R6.5 release budget from measured evidence before the R6.5-WP17 human readiness gate.

## Runtime profiling

Diagnostics collect a rolling 180-frame sample only when diagnostics mode is enabled. Frame intervals are measured from wall-clock `performance.now()` timestamps between rendered callbacks rather than Phaser's smoothed simulation delta, so a genuine main-thread transition stall cannot be hidden by engine delta smoothing/capping.

The R6-WP6.7 browser regression checks normal world-scene transitions against deliberately tolerant CI-safe limits:

- normal diagnostic scene transition under 1 second;
- 95th percentile frame duration under 120 ms after settling;
- no sampled frame over 500 ms during the tested transition window.

These runtime limits remain unchanged by the R6.5 bundle-policy recalibration. They are severe-hitch regression limits, not a claim that 120 ms is the desired player-facing frame target. Ordinary play should remain close to display refresh cadence.

## Update-loop policy

Gameplay-critical movement, collision, gateway detection and race control stay frame-accurate. Managers whose job is to discover or repair presentation objects are allowed to synchronise at 100-120 ms intervals because a fraction-of-a-second presentation delay is not player-visible but removes repeated full scene scans from most frames.
