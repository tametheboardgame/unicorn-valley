import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../story/WorldStoryConversations', () => ({
  startMarigoldConversation: vi.fn(),
  startPebbleConversation: vi.fn(),
  startWillowConversation: vi.fn(),
}));

import { isPointBlocked } from '../world/MapTraversal';
import { SUNBEAM_VILLAGE_MAP } from '../world/SunbeamVillageMap';
import { SUNBEAM_VILLAGE_LAYOUT } from '../world/SunbeamVillageLayout';
import {
  createSunbeamVillageInteractions,
  villageDoorThreshold,
} from './SunbeamVillageInteractions';

describe('Sunbeam Village interaction ownership', () => {
  it('publishes the complete canonical village target set with unique IDs', () => {
    const scene = {} as Phaser.Scene;
    const targets = createSunbeamVillageInteractions(scene);
    const ids = targets.map(({ id }) => id);

    expect(ids).toEqual([
      'interaction:village-bakery',
      'interaction:village-accessory-shop',
      'interaction:village-library',
      'interaction:village-fountain',
      'interaction:village-willow',
      'interaction:village-marigold',
      'interaction:village-pebble',
      'interaction:village-residence-rosehip',
      'interaction:village-residence-bluebell',
      'interaction:village-residence-sunpetal',
      'interaction:village-south-gate',
      'interaction:village-glade-gate',
      'interaction:village-meadow-gate',
    ]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('uses one automatic convention for both village exits', () => {
    const scene = {} as Phaser.Scene;
    const targets = createSunbeamVillageInteractions(scene);
    const exits = targets.filter(({ id }) =>
      ['interaction:village-glade-gate', 'interaction:village-meadow-gate'].includes(id),
    );

    expect(exits).toHaveLength(2);
    expect(exits.every(({ actionKind }) => actionKind === 'enter')).toBe(true);
    expect(exits.every(({ activationMode }) => activationMode === 'automatic')).toBe(true);
    expect(exits.every(({ result }) => result.type === 'callback')).toBe(true);
  });

  it('uses a clear physical doorstep for all shops and residences, away from their return spawns', () => {
    const targets = createSunbeamVillageInteractions({} as Phaser.Scene);
    const doors = targets.filter(({ activationMode }) => activationMode === 'walk-through');
    expect(doors).toHaveLength(6);
    for (const building of [
      ...Object.values(SUNBEAM_VILLAGE_LAYOUT.buildings),
      ...SUNBEAM_VILLAGE_LAYOUT.residences,
    ]) {
      const point = villageDoorThreshold(building.doorstep);
      const target = doors.find(
        (door) =>
          typeof door.position !== 'function' &&
          door.position.x === point.x &&
          door.position.y === point.y,
      );
      expect(target?.directArea).toBeTruthy();
      expect(isPointBlocked(point, SUNBEAM_VILLAGE_MAP.colliders, 30)).toBe(false);
      expect(
        Math.hypot(point.x - building.approach.x, point.y - building.approach.y),
      ).toBeGreaterThan(target?.interactionRadius ?? Infinity);
    }
  });

  it('keeps every player-facing village verb on the shared semantic action contract', () => {
    const scene = {} as Phaser.Scene;
    const targets = createSunbeamVillageInteractions(scene);
    const byId = new Map(targets.map((target) => [target.id, target]));

    expect(byId.get('interaction:village-willow')?.actionKind).toBe('talk');
    expect(byId.get('interaction:village-marigold')?.actionKind).toBe('talk');
    expect(byId.get('interaction:village-pebble')?.actionKind).toBe('talk');
    expect(byId.get('interaction:village-fountain')?.actionKind).toBe('inspect');
    expect(byId.get('interaction:village-south-gate')?.actionKind).toBe('inspect');
    expect(byId.get('interaction:village-residence-rosehip')?.actionKind).toBe('enter');
    expect(byId.get('interaction:village-residence-bluebell')?.actionKind).toBe('enter');
    expect(byId.get('interaction:village-residence-sunpetal')?.actionKind).toBe('enter');
  });
});
