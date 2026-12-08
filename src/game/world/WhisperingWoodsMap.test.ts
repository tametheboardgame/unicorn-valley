import { describe, expect, it } from 'vitest';
import {
  findUnreachableTargets,
  isPointBlocked,
  isPointInsideWalkableBounds,
} from './MapTraversal';
import { WHISPERING_WOODS_MAP, WOODS_BEACH_PASSAGE } from './WhisperingWoodsMap';

describe('Whispering Woods map', () => {
  it('keeps the spawn, landmarks and discoveries reachable through safe walkable space', () => {
    const targets = [
      ...WHISPERING_WOODS_MAP.entrances.map(({ id, approach }) => ({
        id: `entrance:${id}`,
        position: approach,
      })),
      ...WHISPERING_WOODS_MAP.landmarks.map(({ id, position }) => ({
        id: `landmark:${id}`,
        position,
      })),
      ...WHISPERING_WOODS_MAP.discoverySpots.map(({ id, position }) => ({
        id: `discovery:${id}`,
        position,
      })),
    ];

    expect(
      isPointInsideWalkableBounds(WHISPERING_WOODS_MAP, WHISPERING_WOODS_MAP.playerSpawn, 42),
    ).toBe(true);
    expect(
      isPointBlocked(WHISPERING_WOODS_MAP.playerSpawn, WHISPERING_WOODS_MAP.colliders, 42),
    ).toBe(false);
    expect(findUnreachableTargets(WHISPERING_WOODS_MAP, targets, 40, 42)).toEqual([]);
  });

  it('keeps the open Beach passage and return point clear between the new trees', () => {
    const map = WHISPERING_WOODS_MAP;
    const { threshold, returnPoint, trees } = WOODS_BEACH_PASSAGE;
    expect(findUnreachableTargets(map, [{ id: 'beach-return', position: returnPoint }])).toEqual(
      [],
    );
    for (let x = returnPoint.x; x <= threshold.x; x += 20) {
      expect(isPointBlocked({ x, y: threshold.y }, map.colliders, 42)).toBe(false);
    }
    for (const tree of trees) {
      expect(isPointBlocked({ x: tree.x, y: tree.y - 40 }, map.colliders, 42)).toBe(true);
    }
  });

  it('contains the visual identity and navigation anchors required for the region', () => {
    expect(WHISPERING_WOODS_MAP.landmarks.map(({ id }) => id)).toEqual(
      expect.arrayContaining([
        'mooncap-grove',
        'glowfern-arch',
        'lantern-clearing',
        'mossy-whisper-path',
      ]),
    );
    expect(WHISPERING_WOODS_MAP.discoverySpots).toHaveLength(2);
  });
});
