# SH2-B01 — The Wind in the Willows — source and rights record

## Work and territory
Kenneth Grahame (1859–1932), first published in 1908. The English Heritage biography records the author's dates: https://www.english-heritage.org.uk/visit/blue-plaques/kenneth-grahame/ (saved evidence below). UK ordinary literary copyright expires 70 years after author's death, https://www.gov.uk/copyright/how-long-copyright-lasts ; for Grahame's 1932 death, that means 31 December 2002, public domain from 1 January 2003. Original US 1908 publication is outside even the longest applicable 95-year published-work term (US Copyright Office Circular 15A, https://www.copyright.gov/circs/circ15a.pdf ; public domain since at latest 1 January 2004). The Project Gutenberg catalogue separately identifies the item as public domain in the USA. UK/US assessment only; no blanket worldwide rights claim. No new publisher forewords, illustrations, typography or audio used.

## Source selection
- Primary transcription: Project Gutenberg #289, https://www.gutenberg.org/ebooks/289 ; exact HTML https://www.gutenberg.org/files/289/289-h/289-h.htm, retrieved 2026-12-28. The HTML identifies Grahame and the full named work. This is an attributed Gutenberg transcription, not a purported verbatim facsimile of the UK first impression.
- Independent named edition: The Wind in the Willows (1908), Charles Scribner’s Sons, New York. The complete Wikisource transcription is linked against the historical scanned edition at https://en.wikisource.org/wiki/The_Wind_in_the_Willows_(1908) and https://en.wikisource.org/wiki/Index:Wind_in_the_Willows.djvu ; the physical facsimile source is https://commons.wikimedia.org/wiki/File:Wind_in_the_Willows.djvu (Internet Archive https://archive.org/details/windinwillows00grah2). Index shows 308 validated text pages and 10 blank/nontext pages. All twelve corresponding chapter renders fetched and compared, not a single sample. The validation record is a dependable independently proofread historical edition; scan itself not stored locally.
- The Gutenberg chapter headings and full narrative sequence correspond to this validated 1908 edition. Normalised case-insensitive word-token comparison (strip styling, page metadata and punctuation; split hyphenated compounds) matches 99.6369–99.9278% per chapter. Differences are individually recorded in source/COMPARISON.json: examples include whitewash/white wash, some thing/something, twittering/piping and evident transcription glitches. There are 95 contiguous difference runs across the whole work; none is a missing chapter or substantial story passage. The selected Gutenberg text remains unchanged, including differing historical spelling/punctuation; this is not an assertion of exact first-print collation.
- Full Classic is 12 complete chapter themes, 899 ordered story paragraphs, 58,289 whitespace-separated words, 130 paginated prose files, three original scene-divider rules, and preservation of verse line breaks and emphasis where present in source. Source envelope, navigation table, publisher notices, artwork and Project Gutenberg licensing footer are not narrative and are excluded; source is retained separately here. Every paragraph in the PG chapter containers exported once, with stable source-to-page/block mapping. The build script asserts normalised text preservation per paragraph. A single page-level title repeats chapter title with continuation qualifier; no heading inserted into story paragraphs.
- Historical text contains period vocabulary (including ethnic terminology), violence, punishments and tobacco references. It is preserved unchanged as an attributed historical edition. Story House Edition is the default child-oriented new wording, adapting unsafe incidents for children, retaining whimsical plot, and avoiding specific adaptation designs. Modern retelling covers all twelve chapter arcs in the original order.

## Rights exclusion
No Paul Bransom illustrations (d.1979), E. H. Shepard illustrations (d.1976), later publisher covers, film or television designs, soundtrack, or external recordings; no rights to their use are asserted. Only new independent original artwork planned, subject to separate generation and independent review. Cover to be cropped from a reviewed reader scene, without typography or another image commission.

## Verified narrative chapter completeness

| Chapter | PG narrative paragraphs | PG tokens | 1908 validated tokens | Sequence similarity |
|---|---:|---:|---:|---:|
| I. THE RIVER BANK | 93 | 4497 | 4502 | 99.8111% |
| II. THE OPEN ROAD | 65 | 4443 | 4444 | 99.7187% |
| III. THE WILD WOOD | 79 | 4570 | 4573 | 99.9016% |
| IV. MR. BADGER | 62 | 4850 | 4851 | 99.9278% |
| V. DULCE DOMUM | 66 | 5411 | 5415 | 99.8892% |
| VI. MR. TOAD | 83 | 4627 | 4632 | 99.8164% |
| VII. THE PIPER AT THE GATES OF DAWN | 55 | 3854 | 3858 | 99.6369% |
| VIII. TOAD’S ADVENTURES | 60 | 4974 | 4981 | 99.6685% |
| IX. WAYFARERS ALL | 72 | 6039 | 6047 | 99.7683% |
| X. THE FURTHER ADVENTURES OF TOAD | 93 | 6109 | 6112 | 99.8773% |
| XI. “LIKE SUMMER TEMPESTS CAME HIS TEARS” | 108 | 6360 | 6363 | 99.8349% |
| XII. THE RETURN OF ULYSSES | 63 | 4894 | 4894 | 99.6935% |

## Retained evidence — exact SHA-256 hashes

Hashes below include unmodified retrieved HTML/PDF and derived comparison/narrative files, clearly distinguished by filename. Exact bytes can be checked with sha256sum.

- `source/COMPARISON.json` — 11537 bytes — SHA-256 `23f1536a60c53d35c23cf6ba8b59a81e5d3e1288b7452a97b420d2ed4e7640f9`
- `source/build_classic.py` — 2561 bytes — SHA-256 `896c0d95c6a1faadf8029e1edb90a872bf703918a1634f38e77ab8e92401f934`
- `source/compare.py` — 1384 bytes — SHA-256 `6d4b158e55239a64465191ccfac044455252f170e4d9660c41fba9506d9dd5d0`
- `source/english-heritage-author.html` — 88191 bytes — SHA-256 `7a8a477663bfc663347fdac34ae1c4e97d87de0904943dc521c5988307b47a69`
- `source/gutenberg-289.html` — 368918 bytes — SHA-256 `bad713e26a55594d2e74d87b8c6acedb7f2253a97b37fb905df13fbf0797be2a`
- `source/gutenberg-catalogue.html` — 25842 bytes — SHA-256 `29ebcced63978a2f36eb95e65a6d7c1fd5772f4f5074021dcda9fcfe2892052f`
- `source/gutenberg-narrative.txt` — 330982 bytes — SHA-256 `559295b70b0bf6626a07d144a6a3f927fda90e710d80cde24b74c4774fa48cb0`
- `source/uk-copyright.html` — 70842 bytes — SHA-256 `76404f2c73c0243ea7f9d3991c4b5c25cfe8dd82f05d45349ea5536feeb9e64f`
- `source/us-copyright-circ15a.pdf` — 273867 bytes — SHA-256 `6ff3c5612e1cd56469b3eb7d35eba7fd3374843d82744c63ab909225f53b7aef`
- `source/wikisource-ch1.html` — 107663 bytes — SHA-256 `b3734fb5ab4b6fdef7416acd437796c2d93279f1fc396420cec1c5eb19a65193`
- `source/wikisource-ch10.html` — 124173 bytes — SHA-256 `b77c404f81dd8725fc2c221eff8fb6e0e1edf7b056ebddc429b21107a29b521c`
- `source/wikisource-ch11.html` — 124644 bytes — SHA-256 `7cc87c8d153054e627d201b16e1981f9e8778c52706a1a0e8b7ef5aee4348639`
- `source/wikisource-ch12.html` — 119016 bytes — SHA-256 `25eaf0aa142552940c8c7cd3254a64e185475b28934843c8842ddc97d9a84b7b`
- `source/wikisource-ch2.html` — 105677 bytes — SHA-256 `58c3bea086f9811118078c47dcf17867a7d5c7f199af9ebad51e7c863eaa52a3`
- `source/wikisource-ch3.html` — 104155 bytes — SHA-256 `c9e505a0d02ceb7ad1c06956dc58fecabba5586a7a58737d37cc89da7326e12e`
- `source/wikisource-ch4.html` — 106105 bytes — SHA-256 `471dce63be78ec1cd5813f39a56d159294396c2c9ba6c186f0be24875e483d0d`
- `source/wikisource-ch5.html` — 117691 bytes — SHA-256 `e1ac079625a070b0c9ba6f3420a43f7ba626da909c1ecc30774ce38a33240a18`
- `source/wikisource-ch6.html` — 108809 bytes — SHA-256 `c6fa890b6c61ca285abffab8d42c3e00c41f29ce957d6585f50ad4a1c7e26c92`
- `source/wikisource-ch7.html` — 96134 bytes — SHA-256 `61e73292feed63756aa91ed9dd8c63f6c7d860887db0d46964fd9f5a488c9f46`
- `source/wikisource-ch8.html` — 106526 bytes — SHA-256 `a976646c58d841fa9239d6c937b0b869bd38cb93f636618b9783b079fbe08e21`
- `source/wikisource-ch9.html` — 118030 bytes — SHA-256 `0adfff0c9444f028eed20256b4cfbd463d4b0cca03cc6c59357dac3e7b7f686f`
- `source/wikisource-index.html` — 83417 bytes — SHA-256 `cedd730818436da84d03f2b8e10c3589a52b0814d2f65269897a365d818e1c0e`
- `source/wikisource-scan-index.html` — 126725 bytes — SHA-256 `3a8704f01541dacc1af7d10c969e2c3db03f57d1d7b2a273ed0577ab83b0a587`
