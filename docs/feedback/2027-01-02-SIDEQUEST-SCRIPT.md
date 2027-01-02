# Playthrough repair: sidequest captions and preserved save contracts

Candidate scope PT-11, PT-24, PT-33 and PT-44. No audio assets changed or generated. Exact new owner captions live in the cited constants; existing recordings for outdated clues must not be played over changed captions. Final voice refresh belongs to the integrated audio work; these exact strings are the recording ledger, not permission to generate independently.

- Pebble: `src/game/story/SidequestGuidance.ts`, `PEBBLE_COLLECTION_INTRO` and four `PEBBLE_COLLECTION_HINTS`. The old intro/reminder registered bindings remain byte-identical for preservation and exact-binding tests; their obsolete live route is replaced by the new guidance. Return and follow-up remain registered and voiced. Correct locations, unchanged IDs/positions: Moon-glass Washer (1000,1435) west bank south of Little Bridge; Star-headed Screw (2325,1450) east of Bluebell Cottage; Rainbow Spring (2050,1770) south-east of Picnic Hill. Collect three distinct parts, take them to Pebble, consume them and repair the fountain with the existing reward/flag.
- Ripple: `RIPPLE_SHELL_INTRO`, `RIPPLE_SHELL_HINTS` (reedBank, lowerPool, ready; both aliases intro). Old intro/reminder voice bindings remain but are not used for new captions. Return and follow-up retain exact voices. Shell 1 (1980,630) north-east of overlook, shell 2 (2790,1510) grass south-east of lower pool; no coordinate changes. Both are actual proximity pickups, retain the distinct persisted pickup flags, and become more legible with a glimmer. Previously owned shells remain valid, both shells required for normal hand-in.
- Tansy: `TANSY_MAP_HINTS` (notice, bakery, sundial, return); start is environment guidance, complete is the existing approved Tansy line and unchanged. The resident and environment affordances agree on the real order: Village notice board, Bakery recipe shelf, sunny sundial, Tansy. Early clues explain what prerequisite is missing rather than advancing out of order. Day/evening resident placement, existing quest/discovery IDs, rewards unchanged.
- Skipper: `src/game/story/SkipperWindStory.ts`, `SKIPPER_WIND_LINES` (intro, first, second, return, complete; followup unchanged). Standard resident Talk and original route-sketch interaction both call the same owner and authoritative quest engine. Actual Listen at Star Dunes and Feel at Moonlit Point are the two distinct meaningful clues. Return to Skipper or route sketch enables Shoreline Surge and grants the existing card/friendship, once. No race progression shortcuts.

## Exact authored recording ledger

/** New exact authored captions are deliberately unvoiced until the integrated
 * script is recorded. Do not bind these to the older, misleading recordings. */
export const PEBBLE_COLLECTION_INTRO =
  'The fountain needs three odd parts! Look south-west of Little Bridge in the Glade, just east of Bluebell Cottage in Sunbeam, and on the south-east edge of Picnic Hill in the Meadow. Bring all three to me.';

export const PEBBLE_COLLECTION_HINTS = {
  washer:
    'Still looking for the Moon-glass Washer? Follow the west bank of the Glade stream south from Little Bridge. Look for a little round glint in the grass.',
  screw:
    'The Star-headed Screw is just east of Bluebell Cottage, well south of the Story House. Look between the cottages and the playground.',
  spring:
    'The Rainbow Spring is on the south-east edge of Picnic Hill in Rainbow Meadow, just below the picnic spot.',
  ready: 'You have all three peculiar pieces! Bring them to me by the Sunbeam Fountain.',
} as const;



export const RIPPLE_SHELL_INTRO =
  'Hello! I am Ripple. The Brook has lost part of its song. Find two Singing Shells: one above and to the right of my overlook, and one on the grass south of the lower pool. Walk right up to each shell to collect it, then come back to me.';

export const RIPPLE_SHELL_HINTS = {
  reedBank:
    'Look above and to the right of my overlook for the Singing Shell by the reeds. Walk right up to the little pearly shell.',
  lowerPool:
    'Look on the grassy bank south and a little east of the lower pool, not in the water. Walk right up to the Singing Shell.',
  ready:
    'You already have both Singing Shells in your bag! Talk to me so we can restore the Brook song.',
  both: RIPPLE_SHELL_INTRO,
} as const;



export const TANSY_MAP_HINTS = {
  start: 'Tansy’s map is missing three corners. Talk to Tansy to begin the hunt.',
  notice:
    '0 of 3 corners found. First clue: read the Village notice board, where the notices are pinned in the square.',
  bakery:
    '1 of 3 corners found. Next: go inside Sunbeam Bakery and search the recipe shelf for a papery bookmark.',
  sundial:
    '2 of 3 corners found. Last clue: inspect the sunny little sundial in the Village square.',
  return:
    'All three corners are found! Talk to Tansy by the Village square or, in the evening, in Rainbow Meadow.',
  complete: 'The repaired map is pinned down with four bookmarks now. I am taking no chances.',
} as const;

= {
  intro:
    'Help me test a shoreline route! First listen to the striped wind marker in Star Dunes, then feel the breeze at Moonlit Point. Bring both clues back to me to open Shoreline Surge.',
  first:
    '0 of 2 wind clues. Listen to the striped marker high in Star Dunes. It tells you which way the sea breeze is blowing.',
  second:
    '1 of 2 wind clues. Follow the sea breeze south to Moonlit Point and feel where the two breezes cross.',
  return:
    '2 of 2 wind clues! Bring them back to me or my route sketch in Star Dunes.',
  complete:
    'Shoreline Surge is ready! Your two clues gave us a safe shoreline route. Enter the Starlight Beach Cup clubhouse beside Star Dunes to start the race. Your route card is in your bag.',
  followup: 'Shoreline Surge is ready! Enter the Starlight Beach Cup clubhouse beside Star Dunes.',
} as const;

These captions are intentionally unvoiced until the integrated exact-script recording and native route check. The unchanged completion/followup lines may continue using their existing matching approved clips.
