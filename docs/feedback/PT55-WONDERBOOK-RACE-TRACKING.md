# PT-55 — Adventure Wonderbook Race Tracking

Candidate basis: integrated graphics and audio preview commit `844527721089ee21bf2e465ae3d53df5e4e31cd4` (PR #477). Preview-only, no deployment or shared-branch modification.

- Use authoritative Grand Final qualification event roster (16 events), Cup hubs and unlock helpers. Four groups of four, with Nova's tutorial in Meadow and separate Valley Grand Final spread.
- Show Adventure Cup credit, unlock/locked clues, preserved earlier ribbon-only memories, actual recorded race places or trail sparkle scores. Never infer a finish or a position from a Just Games result. Grand Final uses actual Express qualification, ticket and Adventure result.
- Keep original five-race Ribbon Journey and Valley Racing Pennant target/award untouched; earned pennants remain recognised. Reading the book does not change quest state, records or rewards.
- No UI redesign, new races, audio, quest gating changes, or gameplay reward changes.
- Candidate unit suites: WonderbookProgressModel, RainbowCupPoints, GrandFinalProgression, JustGamesRaceAccess, RaceProgression — 66 passed. Architecture check passed. Desktop HUD and portrait native panel route tests added for all 5 spreads, zero-score trail and earned legacy Pennant under partial modern records; qualification evidence to follow from exact candidate.
