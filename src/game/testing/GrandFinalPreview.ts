import { GRAND_FINAL_RACE_ID } from '../../content/r65RaceExpansion';
import { MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import { createMiniGameSession, miniGameSceneData } from '../minigames/MiniGameSession';
import { GRAND_PRIX_LENGTH } from '../racing/GrandFinalKart';
import { applyGrandFinalInvitation } from '../racing/GrandFinalProgression';
import { createGrandFinalRun, type GrandFinalRun } from '../racing/GrandFinalRun';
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
