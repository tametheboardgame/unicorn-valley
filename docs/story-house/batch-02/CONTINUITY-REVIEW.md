# SH2-B02 · final illustration continuity and placement review

30 December 2026. David accepted the grouped preview at 09:55 GMT and explicitly requested the continuity/placement pass followed by merge if satisfactory. Reviewed exact preview head `f234f60614a13c0ab5dd8ddc158228b6a8e5b480` before refreshing to the released ENG-WP5 foundation and documentation checkpoint `2b185156d9d48b571fe87b4e8c8bde2221c1b107`.

## Actual artwork and reading continuity

Decoded and inspected all **188 actual WebPs** in book-by-book sequence (89 original modern and 99 historical). Compared the actual characters, clothing, props, locations and plot stages with the semantic text blocks, both text-edition mappings, cover artwork and historical source ledgers. Specific checks:

- Squirrel Nutkin: red squirrel brothers, Owl Island and Mr Brown remain recognisable; long tail before the leap, short tail only at the reunion. The adaptation-only parcel and reunion pictures are not reused in the historical text.
- Mrs Tiggy-Winkle: Lucie's brown coat and pink dress, the washerwoman's cap, apron and striped skirt, hillside door and tiny kitchen are consistent. Peter's blue jacket and Benjamin's green clothes fit the existing rabbit stories. Historical Potter plates remain in sequence, including the miniature clothes and hedgehog reveal.
- Cinderella: consistent Ella, stepfamily, fairy, prince and glass slippers; three visits preserved, white satin and golden coach, second return to pumpkin, third lost shoe, matching pair at the fitting.
- Jack: Blackey, multicoloured beans, green waistcoat, copper pot, giant and wife, red hen, golden harp and home are coherent. The three later adaptation scenes remain excluded from Classic modern-art reuse where source outcomes differ.
- Beauty and the Beast: Beauty's blue dress and dark hair, father's age and clothes, crimson roses and fountain, shaggy Beast and dark coat, mirror, reunion and white/silver transformation are consistent. The historic alternate artistic appearance is deliberately separate.
- Frog Prince: rose gown, green frog, separate dish and cosy basket, green-clothed prince, eight white horses and the three bands. Pyle's historical confrontation is retained only in the historic text; no misleading modern-art reuse.
- Three Little Pigs: yellow waistcoat, green scarf, red dungarees, three construction materials, wolf, apple and empty churn; final friendly human neighbour is explicitly in the modern text. Historical wolf-in-pot belongs only to the original ending.
- Happy Prince: golden statue with two blue eyes and red sword ruby; ruby, single sapphires, gold and final grey statue follow the giving sequence; same statue/wardrobe, city, swallow and seasonal changes, then the angel. Historical plates retain their distinct artists.
- Selfish Giant: young children, green-clad Giant, peach orchard, isolated winter, spring, ageing and white blossom. Corrected a stern historical profile occurring after his change of heart.
- Railway Children: Bobbie's blue bow/dress, Peter's olive outfit, Phyllis's pink/apron and family appearances, recurring station/railway/cottage, red warning cloth, gifts, Russian guest, Jim's injury and father's reunion. The historic railway's actions remain separate from the modern protected-path retelling. The Full Classic has 20 historic interior plates but only three compatible modern placements; sparse modern art there is intentional, not missing assets.

Within-book modern styling is coherent; historic companion editions intentionally vary by artist. No image regeneration or protected later-edition artwork needed. The originally accepted images are byte-identical; minor painterly interpretation is not treated as a continuity defect.

## Ten precise Full Classic placement repairs

Nine existing generated pictures and one historical plate moved to text describing the pictured action rather than the earlier lead-in or a contradictory later scene. The following final mappings replace the older title-plan placements; update actual manifests and relevant draft scene maps/ledger. No text, chapter/block IDs, art IDs, art bytes, edition choices or save contracts changed.

| Book / image | Old page and block | New page and block | Reason |
| --- | --- | --- | --- |
| Cinderella / kitchen | page-01 p001 | page-01 p005 | Fine dresses and kitchen context |
| Cinderella / magic | page-02 p012 | page-03 p023 | Completed coach and transformed white gown |
| Cinderella / fitting | page-09 p063 | page-10 p066 | Ella actually tries the slipper and reveals its mate |
| Jack / hen | page-10 p068 | page-11 p076 | Jack sees the hen on its golden nest, not the earlier dining-table scene |
| Nutkin / marbles | page-04 p04-b03 | page-04 p04-b04 | Exact oak-apple game |
| Nutkin / honey | page-06 p06-b04 | page-06 p06-b05 | Owl actually eats the honey |
| Nutkin / ninepins | page-06 p06-b06 | page-06 p06-b07 | Actual crabapple and fir-cone game |
| Nutkin / jump | page-08 p08-b01 | page-08 p08-b03 | Actual leap after the verse |
| Tiggy-Winkle / delivery | page-08 p08-b01 | page-08 p08-b02 | Peter and Benjamin's encounter, not just departing downhill |
| Selfish Giant / Robinson profile | page-04 original-p018 | page-01 original-p004 | Stern Giant during his initial rejection, before reconciliation |

Preserve original Potter source-facing plates; generated artwork can be moved to more exact paragraphs. The existing reader suppresses synthetic continuation headings without removing genuine chapter names/page counters or mutating stable identifiers; earlier complete local reader proof and hosted page two verified this.

## Validation and release gate

Machine cross-check against the exact approved preview: **20 editions, 289 pages, 331 total unique-identity illustration placements across the selectable sets**, all paths readable, dimensions matched, nonblank alt text, anchors present, all 188 decoded files byte-identical to Git. Exactly ten mappings changed, no manuscript or placement metadata other than chapter/block reference. Every asset remains represented as cover or illustration. Regenerated catalogue remains 37 titles / 65 editions / 1,313 pages. Previous 848 actual reader-page visits and 516 displayed image placements across title and Adventure entrances had zero errors and disposable Adventure save isolation; prior final CI [52562160190](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52562160190) and WIF [52562152679](https://github.com/tametheboardgame/unicorn-valley/actions/runs/52562152679) passed at the original exact preview. Those are not a substitute for evidence from the refreshed release candidate.

Final exact-head build, static/catalogue, unit, full browser and immutable deployment smoke must pass before authorised squash merge; verify both production hosts and live reader. Native tablet acceptance is not inferred. No B03 or World release authorised.

Local integrated candidate `npm run validate` passed: all 220 unit files, 1,335 tests, format/lint, architecture, verification-policy, TypeScript, catalogue, production build, static smoke and unchanged 112-chunk / 11-startup-chunk budgets. The performance foundation's 32 main-side files were brought into the candidate byte-for-byte; there were zero overlapping paths with the 981-file B02 delta. No source or test contract modifications in the cumulative B02-only diff. Final hosted/CI qualification remains required.
