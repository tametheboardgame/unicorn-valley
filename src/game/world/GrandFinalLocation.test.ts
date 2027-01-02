import { describe, expect, it } from 'vitest';
import { GRAND_FINAL_UNICART_ITEM_ID } from '../../content/r65RaceExpansion';
import {
  GRAND_FINAL_VENUE_LAYOUT as layout,
  GRAND_FINAL_VENUE_MAP as map,
} from './GrandFinalLocation';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import { createDefaultSave } from '../save/createDefaultSave';
import {
  getGrandFinalRoomContent,
  GRAND_FINAL_ROOMS,
  GRAND_FINAL_VILLAGE_DOOR_HIT_AREA,
  GRAND_FINAL_ROOM_EXIT,
  GRAND_FINAL_ROOM_EXHIBIT,
  GRAND_FINAL_ROOM_MAP,
} from './GrandFinalRooms';
import { GRAND_FINAL_VISITOR_ROUTES } from './GrandFinalVillageRoutes';
import {
  findUnreachableTargets,
  isPointBlocked,
  isPointInsideWalkableBounds,
} from './MapTraversal';

describe('Grand Final championship village', () => {
  it('assigns Cinnamon’s cousin Cardamom as the sole café owner', () => {
    expect(GRAND_FINAL_ROOMS.cafe.residentId).toBe('resident:cardamom');
    expect(
      Object.values(GRAND_FINAL_ROOMS).some((room) => room.residentId === 'resident:cinnamon'),
    ).toBe(false);
    expect(getGrandFinalRoomContent('cafe', createDefaultSave()).greet).toContain(
      'Cinnamon’s cousin',
    );
  });
  const targets = [
    { id: 'station', position: layout.returnTrain },
    { id: 'stadium', position: layout.startGate },
    { id: 'trophy', position: layout.trophyApproach },
    { id: 'showroom', position: GRAND_FINAL_ROOMS.showroom.entrance },
    { id: 'welcome', position: layout.information },
    { id: 'cafe', position: GRAND_FINAL_ROOMS.cafe.entrance },
    { id: 'clubhouse', position: layout.athletes },
  ];

  it('arrives south and reaches every landmark through the same walkable map', () => {
    expect(layout.spawn.y).toBeGreaterThan(layout.trophy.y);
    expect(layout.trophy.y).toBeGreaterThan(layout.startGate.y);
    expect(isPointInsideWalkableBounds(map, layout.spawn, 42)).toBe(true);
    expect(isPointBlocked(layout.spawn, map.colliders, 42)).toBe(false);
    expect(findUnreachableTargets(map, targets)).toEqual([]);
  });

  it('can walk and click to reach all four room entrances and the interior exit', () => {
    for (const { entrance, outside } of Object.values(GRAND_FINAL_ROOMS)) {
      const path = findClickNavigationPath(map, layout.spawn, entrance);
      expect(path.at(-1)).toEqual(entrance);
      expect(Math.hypot(outside.x - entrance.x, outside.y - entrance.y)).toBeGreaterThan(31);
      expect(isPointBlocked(outside, map.colliders, 22)).toBe(false);
    }
    for (const target of [GRAND_FINAL_ROOM_EXIT, GRAND_FINAL_ROOM_EXHIBIT]) {
      expect(
        findClickNavigationPath(GRAND_FINAL_ROOM_MAP, GRAND_FINAL_ROOM_MAP.playerSpawn, target).at(
          -1,
        ),
      ).toEqual(target);
    }
  });

  it('keeps all nineteen walking circuits clear for their complete length', () => {
    expect(Object.keys(GRAND_FINAL_VISITOR_ROUTES)).toHaveLength(19);
    const { width, height, offsetY } = GRAND_FINAL_VILLAGE_DOOR_HIT_AREA;
    const doorAreas = Object.entries(GRAND_FINAL_ROOMS).map(([id, { entrance }]) => ({
      id,
      x: entrance.x,
      y: entrance.y + offsetY,
      width,
      height,
    }));
    for (const route of Object.values(GRAND_FINAL_VISITOR_ROUTES)) {
      expect(route.length).toBeGreaterThan(1);
      for (const [index, start] of route.entries()) {
        const end = route[(index + 1) % route.length];
        const samples = Math.max(1, Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / 4));
        for (let sample = 0; sample <= samples; sample++) {
          const fraction = sample / samples;
          const point = {
            x: start.x + (end.x - start.x) * fraction,
            y: start.y + (end.y - start.y) * fraction,
          };
          expect(isPointInsideWalkableBounds(map, point, 42)).toBe(true);
          expect(isPointBlocked(point, map.colliders, 42)).toBe(false);
          // The coordinator's default resident tap zone extends 63px around the sprite.
          expect(isPointBlocked(point, doorAreas, 63)).toBe(false);
        }
      }
    }
  });

  it('keeps Glimmer clear of the narrow showroom-to-Seaglass passage', () => {
    for (let x = 1340; x <= 1520; x += 10) {
      const point = { x, y: 278 };
      expect(isPointBlocked(point, map.colliders, 34)).toBe(false);
      for (const waypoint of GRAND_FINAL_VISITOR_ROUTES.glimmer) {
        expect(Math.hypot(waypoint.x - point.x, waypoint.y - point.y)).toBeGreaterThan(82);
      }
    }
  });

  it('protects the railway, façades, interior display and trophy from walk-through', () => {
    expect(isPointBlocked({ x: 960, y: 1435 }, map.colliders)).toBe(true);
    expect(isPointBlocked({ x: 1560, y: 455 }, map.colliders)).toBe(true);
    expect(isPointBlocked({ x: 360, y: 855 }, map.colliders)).toBe(true);
    expect(isPointBlocked({ x: 640, y: 226 }, GRAND_FINAL_ROOM_MAP.colliders)).toBe(true);
    expect(isPointBlocked(layout.trophy, map.colliders)).toBe(true);
    for (const target of targets) {
      expect(isPointBlocked(target.position, map.colliders, 38)).toBe(false);
    }
  });

  it('uses the earned inventory item as the showroom display authority without changing the save', () => {
    const save = createDefaultSave();
    expect(getGrandFinalRoomContent('showroom', save).hasChampionUnicart).toBe(false);
    save.inventory.itemQuantities[GRAND_FINAL_UNICART_ITEM_ID] = 1;
    const snapshot = structuredClone(save);
    const content = getGrandFinalRoomContent('showroom', save);
    expect(content.hasChampionUnicart).toBe(true);
    expect(content.inspect).toContain('already in your Bag');
    expect(save).toEqual(snapshot);
  });
});
