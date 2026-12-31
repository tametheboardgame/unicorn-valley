# Story House reader: native search input and dark-mode scroll repaint

## Feedback and scope

On 31 December 2026 David reported a transient grey strip at the bottom of the dark reader while scrolling, not present in Light. The first isolated paint-boundary/scroll hint preview improved, but did not resolve, the native desktop occurrence. His second report also identified that a physical Space key press was swallowed in the library search. Keep these changes within the reader and its regression coverage; no catalogue, manuscript, illustration, world gameplay or Adventure-save schema change.

The visible strip crossed the paper and both gutters, including a page with no art. In the second report (Modern Phoenix and the Carpet chapter 4), the intact gutter and paper were different colours, but below a sharp horizontal cut the entire scroll area was filled with the paper colour. The chapter DOM is rendered synchronously before installation. This evidence is consistent with a delayed/corrupt compositor tile rather than fetching missing text.

## Candidate

- Dark reader is opaque already. Render it in the normal document at the viewport size while hiding the underlying game shell from paint, preserving the game shell's viewport bounds, lifetime, and state. Removing the reader or switching to Light automatically restores the shell. No pause or restart. The dark scrollport and paper use the same normal background geometry as Light, with the existing dark palette and muted image treatment; no whole-paper compositor promotion or speculative will-change hint.
- Keep native search input keydown/keyup inside the DOM dialog, stopping propagation only, not default input/editor behaviour. Existing native Space/Enter button activation remains protected. The modal's Escape capture is unchanged; closing the shelf restores Adventure movement.
- The earlier native dark scroll problem did not reproduce as a settled grey strip in headless Chromium. The structural change is a stronger mitigation, not confirmation that the reported hardware-specific repaint is resolved. Native desktop visual acceptance on both the reported Modern chapter and long Classic page is required before the final protected release.

## Verification plan

Use the actual title button and physical shelf, genuine keyboard events (Space, Backspace, Home/Shift+ArrowRight, End, Enter, Escape), multi-word filtering, both themes, Adventure/save isolation, dark loading/error/close restoration, long Classic and illustrated Modern rapid scrolling, desktop and mobile portrait. Preserve every existing assertion/threshold and normal protected CI.

## Controlled compositor and keyboard evidence

At 1204×623 desktop, the exact earlier preview had 11 compositor layers (six drawing content) on both the illustrated Modern chapter 4 and text-only Classic page 3. The new isolated dark reader has five layers (two drawing content); both the 1108×623 game-canvas drawing layer and 1204×623 fixed reader drawing layer are absent. Canvas dimensions remain unchanged, as do the scrollable content heights (2323px Modern and 2021px Classic). Both actual pages scrolled with no browser errors or Adventure-state change; the Light configuration retains its previous fixed-reader and visible-canvas architecture. The desktop screenshots retain the dark controls, text and actual illustration (only the intentionally subtle background geometry is different). No native performance timing claim is made.

On both real entry routes, the previous native keyboard test typed `Black`, pressed Space and incorrectly remained `Black` instead of `Black `. The corrected production build accepted Space and native editing in those routes, matched the multi-word title, retained Enter/Escape and restored directional walking after the physical library closed, with exact save unchanged. The independent two-route browser suite passed (11.4s and 12.5s).

The combined exact local production build passed all seven targeted browser contracts: Classic isolated surface including close/loading/error restoration (16.1s), bedtime reader portrait/theme persistence (28.2s), physical library bedtime appearance/save isolation (17.4s), and title and physical search in both Light and Dark (11.0s, 12.7s, 8.4s and 12.9s). The four search cases use real keyboard events, preserve native selection, filter Black Beauty, retain Escape and restore physical ArrowLeft walking. TypeScript, changed-file Biome (one existing non-null assertion warning), production build, static smoke (13 references) and unchanged performance architecture budget passed: 479.9 KiB raw entry, 539.3 KiB initial gzip, 112 JavaScript chunks and 31.4 KiB largest lazy. No protected threshold or existing contract was weakened. The draft remains a preview, not a declaration of native desktop acceptance.
