import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import { getMiniGameDefinition } from '../minigames/MiniGameCatalogue';
import {
  createMiniGameSession,
  miniGameSceneData,
  readMiniGameSession,
} from '../minigames/MiniGameSession';
import { isPointBlocked } from './MapTraversal';
import {
  STARLIGHT_ARCADE_CABINETS,
  STARLIGHT_ARCADE_EXIT,
  STARLIGHT_ARCADE_MAP,
} from './StarlightArcadeMap';
import { BEACH_ARCADE_DOOR, STARLIGHT_BEACH_MAP } from './StarlightBeachMap';

describe('Starlight Arcade', () => {
  it('keeps the façade and cabinets solid and leaves all thresholds reachable', () => {
    const beach = STARLIGHT_BEACH_MAP;
    expect(isPointBlocked({ x: 980, y: 2390 }, beach.colliders)).toBe(true);
    expect(
      findClickNavigationPath(beach, BEACH_ARCADE_DOOR.outside, BEACH_ARCADE_DOOR.position).at(-1),
    ).toEqual(BEACH_ARCADE_DOOR.position);
    const room = STARLIGHT_ARCADE_MAP;
    for (const cabinet of STARLIGHT_ARCADE_CABINETS) {
      expect(isPointBlocked(cabinet.display, room.colliders)).toBe(true);
    }
    for (const target of [
      STARLIGHT_ARCADE_EXIT,
      ...STARLIGHT_ARCADE_CABINETS.map(({ approach }) => approach),
    ]) {
      expect(findClickNavigationPath(room, room.playerSpawn, target).at(-1)).toEqual(target);
    }
  });

  it('launches canonical games in a sandbox and rejects a writeable arcade payload', () => {
    for (const cabinet of STARLIGHT_ARCADE_CABINETS) {
      expect(getMiniGameDefinition(cabinet.gameId).sandbox.sideEffects).toBe('none');
      const session = createMiniGameSession({
        gameId: cabinet.gameId,
        source: 'arcade',
        ...('variantId' in cabinet ? { variantId: cabinet.variantId } : {}),
        returnTarget: { sceneKey: 'StarlightArcadeScene', mode: 'resume' },
      });
      expect(session.sideEffectPolicy).toBe('sandbox');
      expect(readMiniGameSession(miniGameSceneData(session))).toEqual(session);
      expect(
        readMiniGameSession(miniGameSceneData({ ...session, sideEffectPolicy: 'world' })),
      ).toBeNull();
    }
  });
});
