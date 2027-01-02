# PT54 – Quest tracking and Quest items

Scope: integrated first repair batch, no progression mutation, voice generation, graphical world changes or production deployment.

## Player flow

- Wonderbook gains **Quests** (keyboard Q, active/completed status buttons and 1/2 shortcuts). The main Valley Lights card uses the same chapter selector as the existing Goal. Current quests show the actual saved actionable step, next objective, place/person, hint, and progress; automatic reward/flag/consume steps are excluded from the task count. Unstarted and reference/test quests are not revealed. Completed stories are on a separate filter. Existing Places, Friends, Finds, Races, optional Goals and the five-race legacy Pennant remain unchanged.
- Quest cards use one full card per page so text is not cut off. Existing native portrait companion renders the same card contents and supports touch paging; Book and quest-pocket panels opt into readable native controls on larger portrait tablets.
- Bag's Quest pocket identifies quest-critical and active quest-required items (including normally collectible Ripple/Coral shells), using the same saved quest state; no duplicate items or changes in quantities/categories. A selected quest item explains what current adventure needs it, not future unstarted plot details. Completed collectible items go back to their ordinary pocket. My Quests opens the existing Wonderbook on the active section without resuming the world in between. Closing the Book returns to that original exploration scene.
- A single model reads the existing registry and saved quest ledger; no new save fields, surrogate quest completion flags, or independent progress owner.

## Source coverage

All registered live quests, including the three critter rescues, are mapped to their actual broad area. Current-step objectives derive from authored step definitions. Pebble, Ripple, Tansy, Skipper, Nova, Clover, Pip/Hollow Tree, Fern and the Shore/Valley Lights use existing source-owned clues for the integrated repairs. Explicit next-step guidance for Willow seeds, Maple cake, Breeze, Coral's shell circle, Echo and the odd stone follows existing interactions; generic discovery hints and current-step action provide a safe fallback. Clover's existing route hint is now a shared read-only function; Coral's actual finite shell IDs are shared with the world owner. Echo's offering hint does not pin the play-point outdoors; later Grotto route changes may refine its place when integrated. No undiscovered completed/future quest details are displayed. An obsolete/unrecognized active saved step remains active with a progress-waiting message, never silently marked complete.

## Qualification

Unit regression verifies every live quest's actionable step has a location, objective and hint, correct partial counts, authoritative canonical guidance, no save mutation and Bag item ownership/purpose. Native desktop and portrait routes cover the actual HUD Book and Bag inputs, active/complete filters, item purpose, modal handoff/return, reload, and relevant old PT55 race and Goals checks. Hosted qualification tied to candidate SHA; see evidence before integration.
