# PT14 & PT51 character roles — preview only

- Sage (`resident:sage`) is an elder silver/pearl unicorn with scarf and integrated monocle, using the existing painted supporting-resident renderer. His physical chess plaza position and safe north approach are authored next to the table; the original table remains directly playable. The standard conversation provides a default decline and an affirmative Academy choice. The Academy now uses Sage's same role sprite instead of Lumi, names him, and has lifecycle-owned optional intro voice binding. Neither educational rules nor saved lesson progression changes.
- Cardamom (`resident:cardamom`) is Cinnamon's cousin: mint and coral, spiral horn, integrated chef hat/apron from the existing supporting resident system. She replaces the duplicate Cinnamon *only* in Victory Café; Sunbeam Bakery keeps Cinnamon. Her standard dialogue precedes the existing catalogue, with default decline. The unchanged economy service still validates and persists buying. The catalogue heading is Cardamom’s treats, avoiding the exploration HUD’s duplicate-location-title suppression which hid Victory Café on repeated visits. No new bespoke art files; later graphics integration must visually check these existing-pipeline characters and placement; no voice generated yet.

## Exact reachable voice casting ledger

| Speaker | Binding kind | Exact caption |
| --- | --- | --- |
| resident:sage | choice | A little patience is worth a thousand clever moves. Shall we play chess together? |
| resident:sage | legacy | We can learn one little idea, try a puzzle, or play a whole game. You choose. |
| resident:cardamom | choice | Hello, racer! I am Cardamom, Cinnamon’s cousin. Would you like a little race-day treat? |
| resident:cardamom | short | Berry buns, star biscuits and pink lemonade. Which would you pick for a race-day picnic? |

Sage: wise elder, warm, gently playful, measured rhythm. Cardamom: friendly, lively and distinct from Cinnamon. Exact speaker/caption bindings only; never reuse Lumi or Cinnamon recordings for these roles. Existing dynamic chess lesson messages remain visible and readable, future voice coverage for lessons should be evaluated separately rather than claim every generated move is voiced. No audio/music asset changes in this branch.
