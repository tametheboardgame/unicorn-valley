import { GRAND_FINAL_RACE_ID } from '../../content/r65RaceExpansion';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { createMiniGameSession, miniGameSceneData } from '../minigames/MiniGameSession';
import { GRAND_PRIX_BOOSTS, GRAND_PRIX_LENGTH } from '../racing/GrandFinalKart';
import { applyGrandFinalInvitation } from '../racing/GrandFinalProgression';
import {
  createGrandFinalRun,
  GRAND_FINAL_LAND_LENGTH,
  type GrandFinalRun,
} from '../racing/GrandFinalRun';
import { getRiderTrailKey, RACE_HUB_CUPS } from '../racing/RaceHubCups';
import { recordCupTrail } from '../racing/RainbowCupPoints';
import { SaveService } from '../save/SaveService';
import { GRAND_FINAL_VENUE_LOCATION_ID } from '../world/GrandFinalLocation';

// A diagnostic finish only ever runs against this page-local repository.
export function grandFinalPreview(place: number) {
  let data: string | null = null;
  const service = new SaveService({
    read: () => data,
    write: (value) => {
      data = value;
    },
    remove: () => {
      data = null;
    },
  });
  let save = service.createNewGame();
  save.profile.name = 'Starlight';
  for (const cup of Object.values(RACE_HUB_CUPS)) {
    for (const id of cup.courseIds) {
      const trail = getRiderTrailKey(id);
      if (trail) save = recordCupTrail(save, trail, 0).save;
      else save.activities.racesById[id] = { bestTimeMs: 20000, ribbonIds: [] };
    }
  }
  save = applyGrandFinalInvitation(save, 'world').save;
  save.profile.currentLocationId = GRAND_FINAL_VENUE_LOCATION_ID;
  service.save(save);
  const start = createGrandFinalRun('Starlight');
  const run: GrandFinalRun = {
    ...start,
    elapsedSeconds: 210,
    racers: start.racers.map((racer, i) => ({
      ...racer,
      discipline: 'kart',
      splitSeconds: [75, 145],
      finishTimeSeconds: i === 0 ? 210 : i < place ? 210 - i : null,
      kart: {
        ...racer.kart,
        progress: i < place ? GRAND_PRIX_LENGTH : GRAND_PRIX_LENGTH - 500,
        finished: i < place,
      },
    })),
  };
  return {
    service,
    run,
    data: miniGameSceneData(
      createMiniGameSession({
        gameId: MINI_GAME_IDS.rainbowRunRacing,
        variantId: GRAND_FINAL_RACE_ID,
        source: 'world',
        returnTarget: { sceneKey: 'TitleScene', mode: 'start' },
      }),
    ),
  };
}

/** Diagnostic sandbox fixture only; the caller gates this to development/preview
 * diagnostics and a sandbox session. Let real gameplay cross the changeover or
 * boost, instead of substituting a fake render or writing an Adventure save. */
export function grandFinalDiagnosticRun(initial: GrandFinalRun, fixture: unknown): GrandFinalRun {
  if (fixture === 'near-surf-changeover' && !initial.practiceKartOnly) {
    return {
      ...initial,
      elapsedSeconds: 72,
      racers: initial.racers.map((racer, index) => ({
        ...racer,
        run: {
          ...racer.run,
          movement: { ...racer.run.movement, progress: GRAND_FINAL_LAND_LENGTH - 45 - index * 10 },
        },
      })),
    };
  }
  if (
    (fixture === 'near-kart-pad' || fixture === 'near-kart-pad-miss') &&
    initial.practiceKartOnly
  ) {
    const strip = GRAND_PRIX_BOOSTS[0];
    return {
      ...initial,
      racers: initial.racers.map((racer, index) => ({
        ...racer,
        kart: {
          ...racer.kart,
          progress: strip.start - 240 - index * 85,
          lateral:
            index === 0
              ? fixture === 'near-kart-pad'
                ? strip.lane + 0.08
                : -strip.lane
              : racer.kart.lateral,
          speed: 400,
        },
      })),
    };
  }
  return initial;
}
