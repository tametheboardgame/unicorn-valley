# Eleanor's artwork for Unicorn Valley

David and Eleanor approved the illustrated concepts on 16 December 2026, including the idea of cycling through all three flower designs. Eleanor drew the originals. The illustrated sheets and transparent adaptations were generated from her drawings with OpenAI image generation. The colours, sprite poses and proposed timing are implementation choices for playtesting. The original family photographs are excluded.

These are source assets for later work packages. Nothing here is imported into the live game. Open [the standalone preview](index.html) in a browser alongside the sprites folder. It starts at six times normal speed. Toggle speed for real time or drag the slider to inspect a transition. Reduced motion starts paused.

## EF2.3 · Moonflower Glade

![Approved Moonflowers](concepts/moonflowers.png)

Use the same three stages for every variety. A is the full lunar disc with trailing petals, B is the half moon with six crescent petals, and C is the dark disc with a gold crescent inside a petal cup. Return from C to A without resetting the clock.

- Lilac has paired pointed leaves and a straight stem.
- Rose has warm petals, a bent stem and broad leaves.
- Frost has ice-blue petals, curled leaves and a side bud.

Choose a mixture of varieties with neighbouring clusters, varied spacing and occasional mirrored silhouettes. Keep the chosen variety, orientation and root position fixed per plant. Preserve paths, visibility, and interaction targets independently of the displayed stage. Check roots and transitions against real foliage on tablet and desktop.

Use [bloom.js](bloom.js) with one shared gameplay clock in seconds, horizontal position across the whole grove normalised to 0–1, and a stable numeric plant ID. Never use camera coordinates or separate random growth rates. The 90-second cycle has three 30-second stages. Each holds for 24 seconds then blends over six seconds. A 32-second sweep from west to east plus up to 1.5 seconds of local variation in either direction bounds the maximum difference to 35 seconds forever. Keep playing time across scene changes, pause with gameplay and avoid frame-count timing. No save format change is needed. Check wraparound, returning to the grove, pause/resume, reduced motion and slow frames.

## EF2.4 and EF2.5 · Shell Cove and Shimmers

![Approved shell, coin and pouch](concepts/shells-shimmers.png)

Use shell.png for the star-bearing spiral on sand and in inventory. Keep pickup geometry and rewards. Use shimmer.png for the gold coin beside accessible Shimmer balances and prices. Use pouch.png for the purple star pouch in larger currency views. Preserve the two fabric ties. Compare small icons to arcade tickets and keep the existing currency formatter.

## EF3.2 · Wildlife

![Approved critters](concepts/critters.png)

Mint, worm and bunny are internal file keys, not final names. Each has an idle and a joyful jump pose. Prototype one discovery and safe return before expanding the quest. Preserve the spotted round creature, the curved horned creature and the asymmetric ears. Check poses at gameplay scale, use a stable ground contact and never duplicate a rescued critter.

## Handoff

[The World roadmap](../../work-packages/ELEANOR-FEEDBACK.md) owns the delivery order for EF2.3–EF2.5 and EF3.2. Keep this source pack independent of release checklists.

All 18 [sprites](sprites/) are individual 256 × 256 transparent PNGs. Use bottom centre (0.5, 0.98) for plants and centre for inventory icons. Derive runtime copies only in their assigned work packages. The preview is a timing study. It does not represent actual map placement. The simulation and mock canvas checks do not establish browser or hardware acceptance.
