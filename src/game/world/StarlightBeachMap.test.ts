import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import {
  MOON_SPECKLE_SHELL_ITEM_ID,
  SUNRISE_SPIRAL_SHELL_ITEM_ID,
  WAVE_FAN_SHELL_ITEM_ID,
} from '../../content/r65StarlightBeach';
import {
  beachSurfaceSpeedAt,
  buildBoardwalkPlankSeams,
  clipBoardwalkSeam,
} from './BeachTransportArt';
import {
  findUnreachableTargets,
  isPointBlocked,
  isPointInsideWalkableBounds,
} from './MapTraversal';
import {
  consumeBeachCupHubPlayerSpawn,
  resetStarlightBeachPlayerSpawn,
  STARLIGHT_BEACH_ENTRANCE,
  setBeachCupHubPlayerSpawn,
  setStarlightBeachPlayerSpawn,
} from './StarlightBeachLocation';
import {
  BEACH_COAST,
  BEACH_CUP_DOOR,
  BEACH_FERRY_GATE,
  BEACH_STATION,
  BEACH_TRANSPORT,
  BEACHCOMBING_BASKET,
  BEACHCOMBING_NOTEBOOK,
  STARLIGHT_BEACH_MAP,
} from './StarlightBeachMap';

describe('Starlight Beach map', () => {
  it('shares lightweight arrival metadata with the scene-owned collision map', () => {
    expect(STARLIGHT_BEACH_MAP.entrances[0]).toBe(STARLIGHT_BEACH_ENTRANCE);
    try {
      setStarlightBeachPlayerSpawn({ x: 3130, y: 825 });
      expect(STARLIGHT_BEACH_MAP.playerSpawn).toEqual({ x: 3130, y: 825 });
    } finally {
      resetStarlightBeachPlayerSpawn();
    }
    expect(STARLIGHT_BEACH_MAP.playerSpawn).toEqual(STARLIGHT_BEACH_ENTRANCE.approach);
    setBeachCupHubPlayerSpawn({ x: 220, y: 387 });
    expect(consumeBeachCupHubPlayerSpawn()).toEqual({ x: 220, y: 387 });
    expect(consumeBeachCupHubPlayerSpawn()).toEqual({ x: 640, y: 560 });
  });

  it('keeps the spawn, entrance, landmarks and discovery spots safely reachable', () => {
    const targets = [
      ...STARLIGHT_BEACH_MAP.entrances.map(({ id, approach }) => ({
        id: `entrance:${id}`,
        position: approach,
      })),
      ...STARLIGHT_BEACH_MAP.landmarks.map(({ id, position }) => ({
        id: `landmark:${id}`,
        position,
      })),
      ...STARLIGHT_BEACH_MAP.discoverySpots.map(({ id, position }) => ({
        id: `discovery:${id}`,
        position,
      })),
    ];

    expect(
      isPointInsideWalkableBounds(STARLIGHT_BEACH_MAP, STARLIGHT_BEACH_MAP.playerSpawn, 42),
    ).toBe(true);
    expect(isPointBlocked(STARLIGHT_BEACH_MAP.playerSpawn, STARLIGHT_BEACH_MAP.colliders, 42)).toBe(
      false,
    );
    expect(findUnreachableTargets(STARLIGHT_BEACH_MAP, targets, 40, 42)).toEqual([]);
  });

  it('leaves a connected pier deck between protected water and a safe end rail', () => {
    const targets = [
      ...Object.values(BEACH_TRANSPORT).map(({ label, position }) => ({ id: label, position })),
      { id: 'beach-cup-approach', position: BEACH_CUP_DOOR.approach },
      { id: 'ferry-gate', position: BEACH_FERRY_GATE.position },
    ];
    const colliders = STARLIGHT_BEACH_MAP.colliders;
    expect(findUnreachableTargets(STARLIGHT_BEACH_MAP, targets, 40, 42)).toEqual([]);
    const coast = BEACH_COAST;
    expect(isPointBlocked({ x: coast.pierX, y: 2090 }, colliders, 42)).toBe(false);
    expect(isPointBlocked({ x: coast.pierX, y: 2250 }, colliders, 42)).toBe(false);
    expect(isPointBlocked({ x: coast.pierLeft - 50, y: 2090 }, colliders, 42)).toBe(true);
    expect(isPointBlocked({ x: coast.pierRight + 50, y: 2090 }, colliders, 42)).toBe(true);
    expect(isPointBlocked({ x: coast.pierX, y: coast.deckEnd + 10 }, colliders, 42)).toBe(true);
  });

  it('keeps the cup doorstep reachable and the return spawn outside its physical crossing', () => {
    const { walkThrough, returnPoint } = BEACH_CUP_DOOR;
    expect(isPointBlocked(walkThrough, STARLIGHT_BEACH_MAP.colliders, 38)).toBe(false);
    expect(findClickNavigationPath(STARLIGHT_BEACH_MAP, returnPoint, walkThrough).at(-1)).toEqual(
      walkThrough,
    );
    expect(
      Math.hypot(walkThrough.x - returnPoint.x, walkThrough.y - returnPoint.y),
    ).toBeGreaterThan(34);
  });

  it('seals the land perimeter except for the existing Woods passage', () => {
    const colliders = STARLIGHT_BEACH_MAP.colliders;
    for (const point of [
      { x: 1800, y: 150 },
      { x: 120, y: 700 },
      { x: 120, y: 1600 },
      { x: 3500, y: 1050 },
      { x: 2400, y: 2050 },
      { x: 1000, y: 2370 },
      { x: 1580, y: 190 },
      { x: BEACH_STATION.left, y: 382 },
    ]) {
      expect(isPointBlocked(point, colliders, 42)).toBe(true);
    }
    expect(isPointBlocked({ x: 120, y: 1140 }, colliders, 42)).toBe(false);
  });

  it('requires the station hall to reach the fenced platform', () => {
    const s = BEACH_STATION;
    const platform = [{ id: 'platform-notice', position: BEACH_TRANSPORT.station.position }];
    expect(findUnreachableTargets(STARLIGHT_BEACH_MAP, platform)).toEqual([]);
    expect(isPointBlocked({ x: s.centreX, y: 575 }, STARLIGHT_BEACH_MAP.colliders, 42)).toBe(false);
    const closedHall = {
      ...STARLIGHT_BEACH_MAP,
      colliders: [
        ...STARLIGHT_BEACH_MAP.colliders,
        {
          id: 'test:close-hall',
          x: s.centreX,
          y: 590,
          width: s.doorRight - s.doorLeft,
          height: 32,
        },
      ],
    };
    expect(findUnreachableTargets(closedHall, platform)).toEqual(['platform-notice']);
  });

  it('leaves the jetty reachable but seals the gangway and sea beyond the gate', () => {
    const c = BEACH_COAST;
    expect(isPointBlocked(BEACH_FERRY_GATE.position, STARLIGHT_BEACH_MAP.colliders, 42)).toBe(
      false,
    );
    expect(isPointBlocked({ x: c.gateX, y: 2530 }, STARLIGHT_BEACH_MAP.colliders, 42)).toBe(true);
    expect(
      isPointBlocked({ x: c.jettyRight + 60, y: 2530 }, STARLIGHT_BEACH_MAP.colliders, 42),
    ).toBe(true);
    expect(
      findUnreachableTargets(STARLIGHT_BEACH_MAP, [
        { id: 'ferry-gate', position: BEACH_FERRY_GATE.position },
      ]),
    ).toEqual([]);
  });

  it('preserves full speed on timber and platform, with a modest sand slowdown', () => {
    for (const point of [
      { x: 500, y: 1125 },
      { x: 1580, y: 850 },
      { x: BEACH_COAST.pierX, y: 2070 },
      { x: 1460, y: 2650 },
      BEACH_FERRY_GATE.position,
      BEACH_TRANSPORT.station.position,
    ]) {
      expect(beachSurfaceSpeedAt(point)).toBe(1);
    }
    for (const point of [
      { x: 500, y: 1360 },
      { x: 900, y: 1400 },
      { x: 2250, y: 1770 },
    ]) {
      expect(beachSurfaceSpeedAt(point)).toBe(0.9);
    }
  });

  it('clips branch plank seams to the edge of the higher-priority boardwalk', () => {
    const main = [{ from: { x: 0, y: 100 }, to: { x: 400, y: 100 }, width: 100 }];
    const clipped = clipBoardwalkSeam({ x: 200, y: 0 }, { x: 200, y: 200 }, main);
    expect(clipped).toHaveLength(2);
    expect(clipped[0].from).toEqual({ x: 200, y: 0 });
    expect(clipped[0].to.y).toBeLessThan(48);
    expect(clipped[1].from.y).toBeGreaterThan(152);
    expect(clipped[1].to).toEqual({ x: 200, y: 200 });
    expect(clipBoardwalkSeam({ x: 180, y: 92 }, { x: 220, y: 108 }, main)).toEqual([]);
    const clear = { from: { x: 150, y: 10 }, to: { x: 250, y: 10 } };
    expect(clipBoardwalkSeam(clear.from, clear.to, main)).toEqual([clear]);
  });

  it('keeps the plank seams continuous across a bend and covers the terminal caps', () => {
    const seams = buildBoardwalkPlankSeams(
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
      ],
      100,
    );
    const centres = seams.map(({ from, to }) => ({
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2,
    }));
    expect(centres.some(({ x, y }) => x > 75 && x < 100 && y === 0)).toBe(true);
    expect(centres.some(({ x, y }) => x === 100 && y > 0 && y < 25)).toBe(true);
    expect(centres.some(({ x }) => x < 0)).toBe(true);
    expect(centres.some(({ y }) => y > 100)).toBe(true);
  });

  it('contains the four distinct Beach subareas required by WP9', () => {
    expect(STARLIGHT_BEACH_MAP.landmarks.map(({ id }) => id)).toEqual(
      expect.arrayContaining(['shell-cove', 'tide-pools', 'star-dunes', 'moonlit-point']),
    );
  });

  it('puts both independent beachcombing supplies and all collectible shells on reachable sand, not boardwalk', () => {
    const points = [
      { id: 'basket', position: BEACHCOMBING_BASKET },
      { id: 'notebook', position: BEACHCOMBING_NOTEBOOK },
      ...STARLIGHT_BEACH_MAP.discoverySpots.filter((spot) => 'itemId' in spot),
    ];
    for (const { id, position } of points) {
      expect(beachSurfaceSpeedAt(position), id).toBeLessThan(1);
      expect(
        isPointBlocked(
          position,
          STARLIGHT_BEACH_MAP.colliders,
          id === 'basket' || id === 'notebook' ? 42 : 0,
        ),
        id,
      ).toBe(false);
    }
    expect(findUnreachableTargets(STARLIGHT_BEACH_MAP, points, 40, 42)).toEqual([]);
    expect(
      Math.hypot(
        BEACHCOMBING_NOTEBOOK.x - BEACHCOMBING_BASKET.x,
        BEACHCOMBING_NOTEBOOK.y - BEACHCOMBING_BASKET.y,
      ),
    ).toBeGreaterThan(200);
  });

  it('ships a finite three-shell Starlight Shell collection in the core region', () => {
    const itemIds = STARLIGHT_BEACH_MAP.discoverySpots.flatMap((spot) =>
      spot.itemId ? [spot.itemId] : [],
    );

    expect(itemIds).toEqual([
      SUNRISE_SPIRAL_SHELL_ITEM_ID,
      MOON_SPECKLE_SHELL_ITEM_ID,
      WAVE_FAN_SHELL_ITEM_ID,
    ]);
    expect(new Set(itemIds).size).toBe(3);
  });
});
