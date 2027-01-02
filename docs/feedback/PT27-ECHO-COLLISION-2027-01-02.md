# PT27 — Echo's actual footprint

Parent: exact qualified PT03 stage2b commit `7de28955d2d2118f4ec3f1195bb48e35626552ba`. No changes to Grotto entry/exit lock, quest progress, rewards, art, voice or pool colliders.

Native services trace (run 53307394949) showed the actual painted Echo in the near-bank Grotto. Her supporting-resident sprite uses 0.96 scale, 0.78 vertical origin, a mostly transparent canvas ~158×105, and a visible body around x240–282 with hooves at y~502. The former 180×210 collision rectangle at (262,479) had top y374 and bottom y584, far beyond even the transparent canvas; the old four-side test required large gaps to reserve nameplate space. Nameplates, hair and horn should not block a walkable floor.

The local Echo footprint now matches her grounded body: 76×38 centred on (262,500). The actual Talk radius and portrait/audio callback retain their existing contract; the approach point at (350,518) is closer yet clear at the standard 38px click-navigation buffer. Native keyboard four-side tests still require a solid footprint, but no longer enforce the oversized invisible gap. A real native touch route from the normal Grotto spawn crosses the near bank and directly behind Echo at y420, then reaches her and opens the legitimate Talk dialogue. The map test also requires this close bank and its counterpart below her at y570 to remain open rather than taking a distant detour. Existing pool/notes/workshop colliders stay unchanged.

Local exact candidate: nine targeted map/path unit tests plus typecheck/architecture. Hosted exact native qualification and screenshot inspection required before integration.
