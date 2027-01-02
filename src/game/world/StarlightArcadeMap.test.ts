import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import { getMiniGameDefinition, MINI_GAME_IDS } from '../minigames/MiniGameCatalogue';
import {
  createMiniGameSession,
  miniGameSceneData,
  readMiniGameSession,
} from '../minigames/MiniGameSession';
import { greens } from '../minigames/MoonbeamCourse';
import { MOONBEAM_GOLF_RESIDENTS } from '../population/MoonbeamGolfResidents';
import { R6_AMBIENT_RESIDENT_PLACEMENTS } from '../population/R6SupportingResidentContent';
import { createDefaultSave } from '../save/createDefaultSave';
import { isPointBlocked } from './MapTraversal';
import { moonbeamPreviewCourse } from './MoonbeamCoursePreview';
import {
  arcadeBayEntrance,
  arcadeBayWalls,
  arcadeLanding,
  CLOUD_CLAW_CABINET,
  CROSSING_CABINET,
  PEARL_PITCH_CABINET,
  PIER_PUCK_CABINET,
  rememberedArcadeFloor,
  STARLIGHT_ARCADE_BAYS,
  STARLIGHT_ARCADE_CABINETS,
  STARLIGHT_ARCADE_EXIT,
  STARLIGHT_ARCADE_GAME_BAYS,
  STARLIGHT_ARCADE_MAP,
  STARLIGHT_ARCADE_STAIRS,
  STARLIGHT_ARCADE_UPPER_MAP,
  STARLIGHT_ARCADE_VENDING,
  STARLIGHT_ARCADE_VISITORS,
  STARLIGHT_GOLF_HOLES,
  STARLIGHT_GOLF_VISITORS,
  STARLIGHT_PRIZE_COUNTER,
  STARLIGHT_REELS_CABINETS,
  withRememberedArcadeFloor,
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
    expect(isPointBlocked(CLOUD_CLAW_CABINET.display, room.colliders)).toBe(true);
    expect(isPointBlocked(PEARL_PITCH_CABINET.display, room.colliders)).toBe(true);
    for (const cabinet of STARLIGHT_ARCADE_CABINETS) {
      expect(isPointBlocked(cabinet.display, room.colliders), cabinet.title).toBe(true);
      expect(
        findClickNavigationPath(room, room.playerSpawn, cabinet.approach).at(-1),
        cabinet.title,
      ).toEqual(cabinet.approach);
    }
    expect(isPointBlocked(PIER_PUCK_CABINET.display, room.colliders)).toBe(true);
    expect(isPointBlocked(STARLIGHT_PRIZE_COUNTER.display, room.colliders)).toBe(true);
    for (const target of [
      STARLIGHT_ARCADE_EXIT,
      CLOUD_CLAW_CABINET.approach,
      PEARL_PITCH_CABINET.approach,
      PIER_PUCK_CABINET.approach,
      STARLIGHT_PRIZE_COUNTER.approach,
    ]) {
      expect(findClickNavigationPath(room, room.playerSpawn, target).at(-1)).toEqual(target);
    }
  });

  it('keeps both stair thresholds and all six tee approaches reachable', () => {
    for (const floor of ['ground', 'upper'] as const) {
      const map = floor === 'ground' ? STARLIGHT_ARCADE_MAP : STARLIGHT_ARCADE_UPPER_MAP;
      const spawn = arcadeLanding(floor);
      const stairs = STARLIGHT_ARCADE_STAIRS[floor];
      const well = { x: stairs.x, y: stairs.y + (floor === 'upper' ? 60 : -75) };
      expect(isPointBlocked(spawn, map.colliders, 38)).toBe(false);
      expect(isPointBlocked(well, map.colliders)).toBe(true);
      const destination = stairs;
      expect(isPointBlocked(stairs, map.colliders)).toBe(false);
      expect(findClickNavigationPath(map, map.playerSpawn, destination).at(-1)).toEqual(
        destination,
      );
    }
    // The upper end of the physical lower stairwell joins the back wall:
    // no path behind the stairs, and the actual front remains reachable.
    for (let y = 192; y <= 300; y += 4) {
      for (const dx of [-130, -100, 0, 100, 130]) {
        expect(
          isPointBlocked(
            { x: STARLIGHT_ARCADE_STAIRS.ground.x + dx, y },
            STARLIGHT_ARCADE_MAP.colliders,
          ),
        ).toBe(true);
      }
    }
    for (const dx of [-118, 118]) {
      expect(
        isPointBlocked(
          { x: STARLIGHT_ARCADE_STAIRS.ground.x + dx, y: 342 },
          STARLIGHT_ARCADE_MAP.colliders,
        ),
      ).toBe(true);
    }
    for (const dx of [-110, 110]) {
      expect(
        isPointBlocked(
          { x: STARLIGHT_ARCADE_STAIRS.upper.x + dx, y: 1515 },
          STARLIGHT_ARCADE_UPPER_MAP.colliders,
        ),
      ).toBe(true);
    }
    expect(
      STARLIGHT_ARCADE_GAME_BAYS.every((bay) =>
        isPointBlocked(bay, STARLIGHT_ARCADE_MAP.colliders),
      ),
    ).toBe(true);
    for (const hole of STARLIGHT_GOLF_HOLES) {
      const tee = { x: hole.x + (hole.side === 'left' ? 342 : -342), y: hole.y };
      expect(
        findClickNavigationPath(STARLIGHT_ARCADE_UPPER_MAP, arcadeLanding('upper'), tee).at(-1),
      ).toEqual(tee);
    }
    expect(
      STARLIGHT_GOLF_HOLES.every((hole) =>
        isPointBlocked(hole, STARLIGHT_ARCADE_UPPER_MAP.colliders),
      ),
    ).toBe(true);
  });

  it('remembers only a real stair floor change without changing other progress', () => {
    const save = createDefaultSave();
    save.inventory.itemQuantities['item:rainbow-run-sparkle'] = 12;
    save.activities.starlightArcade = { tickets: 10 };
    expect(rememberedArcadeFloor(save)).toBe('ground');
    expect(withRememberedArcadeFloor(save, 'ground')).toBe(save);
    const upstairs = withRememberedArcadeFloor(save, 'upper');
    expect(rememberedArcadeFloor(upstairs)).toBe('upper');
    expect(upstairs.inventory).toBe(save.inventory);
    expect(upstairs.activities).toBe(save.activities);
    expect(withRememberedArcadeFloor(upstairs, 'upper')).toBe(upstairs);
    expect(withRememberedArcadeFloor(upstairs, 'ground')).toEqual(save);
  });

  it('has wide open entrances and space to walk inside every bay', () => {
    for (const floor of ['ground', 'upper'] as const) {
      const map = floor === 'ground' ? STARLIGHT_ARCADE_MAP : STARLIGHT_ARCADE_UPPER_MAP;
      for (const bay of STARLIGHT_ARCADE_BAYS[floor]) {
        const entry = arcadeBayEntrance(bay);
        const inside = { x: entry.x + (bay.opensTo === 'east' ? -78 : 78), y: entry.y };
        const wall = arcadeBayWalls(bay)[2];
        for (const dy of [-50, 0, 50]) {
          const lane = { x: entry.x, y: entry.y + dy };
          expect(isPointBlocked(lane, map.colliders, 38), bay.title).toBe(false);
        }
        expect(isPointBlocked(wall, map.colliders), bay.title).toBe(true);
        expect(findClickNavigationPath(map, map.playerSpawn, inside).at(-1), bay.title).toEqual(
          inside,
        );
      }
    }
  });

  it('aligns the rotated tables and leaves space at the reels, stairs and maze', () => {
    const room = STARLIGHT_ARCADE_MAP;
    const puck = PIER_PUCK_CABINET.display;
    const pool = STARLIGHT_ARCADE_GAME_BAYS.find(({ id }) => id === 'tidepool-billiards');
    if (!pool) throw new Error('Missing Tidepool Billiards table');
    expect(puck.y).toBe(pool.y);
    expect(puck.height).toBeGreaterThan(puck.width);
    expect(pool.height).toBeGreaterThan(pool.width);
    expect(puck.height / puck.width).toBeLessThan(1.65);
    expect(pool.height / pool.width).toBeLessThan(1.65);
    expect(STARLIGHT_REELS_CABINETS.map(({ level }) => level)).toEqual(['Easy', 'Medium', 'Hard']);
    for (const { approach } of STARLIGHT_REELS_CABINETS) {
      for (const visitor of STARLIGHT_ARCADE_VISITORS) {
        expect(Math.hypot(approach.x - visitor.x, approach.y - visitor.y)).toBeGreaterThan(90);
      }
    }
    for (const fixture of STARLIGHT_ARCADE_VENDING) {
      expect(isPointBlocked(fixture, room.colliders)).toBe(true);
      const approach = { x: fixture.x, y: fixture.y + fixture.height / 2 + 40 };
      expect(findClickNavigationPath(room, room.playerSpawn, approach).at(-1)).toEqual(approach);
    }
  });

  it('provides a reachable Talk approach outside the resident collision release ring', () => {
    const map = STARLIGHT_ARCADE_MAP;
    for (const visitor of STARLIGHT_ARCADE_VISITORS) {
      const distance = Math.hypot(visitor.approach.x - visitor.x, visitor.approach.y - visitor.y);
      expect(distance, visitor.id).toBeGreaterThan(82);
      expect(distance, visitor.id).toBeLessThan(120);
      expect(isPointBlocked(visitor.approach, map.colliders, 34), visitor.id).toBe(false);
      expect(
        findClickNavigationPath(map, map.playerSpawn, visitor.approach).at(-1),
        visitor.id,
      ).toEqual(visitor.approach);
    }
  });

  it('replaces the Moon Map with a reachable, always physical Crossing cabinet in the Maze Nook', () => {
    const room = STARLIGHT_ARCADE_MAP;
    const maze = STARLIGHT_ARCADE_BAYS.ground.find((bay) => bay.id === 'maze')!;
    const cabinet = CROSSING_CABINET;
    expect(cabinet.display.x).toBe(400);
    expect(cabinet.display.y).toBeGreaterThan(maze.y);
    expect(cabinet.display.x).toBeLessThan(maze.x + maze.width);
    expect(room.colliders.some((c) => c.id === 'moonlight-chart')).toBe(false);
    expect(isPointBlocked({ x: 1140, y: 920 }, room.colliders, 38)).toBe(false);
    expect(isPointBlocked(cabinet.display, room.colliders)).toBe(true);
    expect(isPointBlocked(cabinet.approach, room.colliders, 38)).toBe(false);
    expect(findClickNavigationPath(room, room.playerSpawn, cabinet.approach).at(-1)).toEqual(
      cabinet.approach,
    );
    const mazeGame = STARLIGHT_ARCADE_CABINETS.find((c) => c.id === 'moonlight-maze')!;
    expect(isPointBlocked(mazeGame.approach, room.colliders, 38)).toBe(false);
    expect(findClickNavigationPath(room, cabinet.approach, mazeGame.approach).at(-1)).toEqual(
      mazeGame.approach,
    );
  });

  it('uses each authoritative playable green in order and distinct visual terrain', () => {
    for (const hole of STARLIGHT_GOLF_HOLES) {
      expect(moonbeamPreviewCourse(hole.number), hole.id).toBe(greens[hole.number - 1]);
    }
    expect(moonbeamPreviewCourse(1).pins).toHaveLength(0);
    expect(moonbeamPreviewCourse(2).pins[0].r).toBe(115);
    expect(moonbeamPreviewCourse(3).pins[0].travel).toBeGreaterThan(0);
    expect(moonbeamPreviewCourse(4).pins.filter((p) => p.spring)).toHaveLength(5);
    expect(moonbeamPreviewCourse(5).bridges).toHaveLength(2);
    expect(moonbeamPreviewCourse(6).portals).toHaveLength(3);
    expect(() => moonbeamPreviewCourse(7)).toThrow('Unknown Moonbeam hole');
  });

  it('places exclusive upstairs residents with solid feet and accessible Talk spots without obstructing any tee or stair', () => {
    const map = STARLIGHT_ARCADE_UPPER_MAP;
    expect(STARLIGHT_GOLF_VISITORS.map((v) => v.id)).toEqual(
      MOONBEAM_GOLF_RESIDENTS.map((r) => r.id),
    );
    for (const visitor of STARLIGHT_GOLF_VISITORS) {
      expect(STARLIGHT_ARCADE_VISITORS.some((v) => String(v.id) === visitor.id)).toBe(false);
      expect(R6_AMBIENT_RESIDENT_PLACEMENTS.some((v) => String(v.residentId) === visitor.id)).toBe(
        false,
      );
      expect(isPointBlocked(visitor, map.colliders)).toBe(true);
      expect(isPointBlocked(visitor.approach, map.colliders, 38)).toBe(false);
      expect(findClickNavigationPath(map, map.playerSpawn, visitor.approach).at(-1)).toEqual(
        visitor.approach,
      );
      expect(
        Math.hypot(visitor.x - visitor.approach.x, visitor.y - visitor.approach.y),
      ).toBeGreaterThan(82);
      expect(
        Math.hypot(visitor.x - visitor.approach.x, visitor.y - visitor.approach.y),
      ).toBeLessThan(120);
      for (const hole of STARLIGHT_GOLF_HOLES) {
        const tee = { x: hole.x + (hole.side === 'left' ? 342 : -342), y: hole.y };
        expect(Math.hypot(visitor.x - tee.x, visitor.y - tee.y)).toBeGreaterThan(140);
        expect(findClickNavigationPath(map, visitor.approach, tee).at(-1)).toEqual(tee);
      }
    }
    expect(
      findClickNavigationPath(map, map.playerSpawn, STARLIGHT_ARCADE_STAIRS.upper).at(-1),
    ).toEqual(STARLIGHT_ARCADE_STAIRS.upper);
  });

  it('sets out exactly three numbered holes on each side of the aisle', () => {
    const left = STARLIGHT_GOLF_HOLES.filter(({ side }) => side === 'left');
    const right = STARLIGHT_GOLF_HOLES.filter(({ side }) => side === 'right');
    expect(left.map(({ number }) => number)).toEqual([1, 2, 3]);
    expect(right.map(({ number }) => number)).toEqual([4, 5, 6]);
    expect(left.map(({ y }) => y)).toEqual(right.map(({ y }) => y).reverse());
  });

  it('launches canonical games in a sandbox and rejects a writeable arcade payload', () => {
    expect(getMiniGameDefinition(MINI_GAME_IDS.pearlPitch).sandbox.sideEffects).toBe('none');
    const session = createMiniGameSession({
      gameId: MINI_GAME_IDS.pearlPitch,
      source: 'arcade',
      returnTarget: { sceneKey: 'StarlightArcadeScene', mode: 'resume' },
    });
    expect(session.sideEffectPolicy).toBe('sandbox');
    expect(readMiniGameSession(miniGameSceneData(session))).toEqual(session);
    expect(
      readMiniGameSession(miniGameSceneData({ ...session, sideEffectPolicy: 'world' })),
    ).toBeNull();
  });
});
