---
id: EF3.4C
title: Coral’s repeatable beachcombing reward
status: waiting_human
autonomy: amber
depends_on: [EF3.4B]
parallel_safe: true
human_gate: playtest
mini_game_platform_impact: Existing Adventure and Just Games sessions, no new catalogue entry.
test_impact_stage: provisional
test_impact_scope: First and repeat awards, notebook, sandbox, input, storage and Arcade spending.
---

# EF3.4C · Coral’s notebook

David approved the mixed Bakery counter and the proposed repeat trial on 22 December. [PR #424](https://github.com/tametheboardgame/unicorn-valley/pull/424) carries [selling](EF3.4B-BAKERY-SALES.md), beachcombing and the [economy review](EF3.4D-ACCEPTANCE.md) together.

## Adventure

After Coral’s shell story, open the notebook on Starlight Beach. There is no entry fee or timer. Notice four different things on the page. The first completed page gives the existing 2-Shimmer milestone. Each fresh repeat gives 2 Shimmers, including visits to trails already in the collection. Reading the notebook, returning early or pressing a selected clue again pays nothing. Just Games stays free of Adventure progress and payments.

Crab Tracks, Tidepool Star and Moon Shell appear before the cycle repeats. The collection still has three pages. Identical discoveries never accumulate. The result distinguishes a new discovery from a return to a familiar trail. The first reward receipt and notebook save together so the world reward listener cannot claim the milestone twice. Failed saves leave the last clue available to try again. No new save fields are required.

## Playtest

Open the branch preview with `?diagnostics=1&visit=coral`. This temporary profile starts with an empty purse after Coral’s quest. Refresh to reset it.

1. Tap three clues and repeat one. Check that progress stays at three.
2. Finish the page and check the first bonus. Choose Beachcomb again and complete the next page. Check that only one repeat payment appears.
3. Finish all three trails and try the fourth page. Leave for the beach and check the wallet. Repeat on a portrait phone or with the number keys.
4. In Just Games, complete a practice page. The Adventure notebook and wallet should stay unchanged.
