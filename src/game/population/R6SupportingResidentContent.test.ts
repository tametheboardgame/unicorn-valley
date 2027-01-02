import { describe, expect, it } from 'vitest';
import { findClickNavigationPath } from '../input/ClickNavigationPath';
import { EXPLORATION_MAIN_ROUTES } from '../world/ExplorationPathRoutes';
import {
  FIREFLY_GROVE_STEPS,
  FIREFLY_GROVE_WALK_THROUGH,
  WHISPERING_WOODS_MAP,
} from '../world/WhisperingWoodsMap';
import { isPointBlocked } from '../world/MapTraversal';
import { SUNBEAM_VILLAGE_LAYOUT } from '../world/SunbeamVillageLayout';
import { SUNBEAM_VILLAGE_MAP } from '../world/SunbeamVillageMap';
import {
  CRYSTAL_BROOK_MAP,
  CRYSTAL_BROOK_ECHO_WAYPOINTS,
  CRYSTAL_BROOK_GROTTO_THRESHOLD,
} from '../world/CrystalBrookMap';
import { RAINBOW_MEADOW_MAP } from '../world/RainbowMeadowMap';
import { R6_RACE_HUB_RESIDENTS } from './R6RaceHubResidents';
import {
  SAGE,
  CARDAMOM,
  R6_AMBIENT_RESIDENT_PLACEMENTS,
  R6_SMALL_WORLD_INTERACTIONS,
  R6_SUPPORTING_RESIDENTS,
} from './R6SupportingResidentContent';
import { R6_AMBIENT_RESIDENT_STORY_ANCHORS } from './R6SupportingResidentStateContent';
import { VILLAGE_INTERIOR_RESIDENT_ASSIGNMENTS } from './VillageInteriorOccupancy';

function requirePlacement(residentId: string, sceneKey: string) {
  const placement = R6_AMBIENT_RESIDENT_PLACEMENTS.find(
    (candidate) => candidate.residentId === residentId && candidate.sceneKey === sceneKey,
  );
  if (!placement) {
    throw new Error(`Missing placement for ${residentId} in ${sceneKey}`);
  }
  return placement;
}

describe('R6.5 functional resident placements', () => {
  it('defines Sage and Cardamom once without ambient clones', () => {
    for (const role of [SAGE, CARDAMOM]) {
      expect(R6_SUPPORTING_RESIDENTS.filter((resident) => resident.id === role.id)).toHaveLength(1);
      expect(
        R6_AMBIENT_RESIDENT_PLACEMENTS.some((placement) => placement.residentId === role.id),
      ).toBe(false);
    }
    expect(CARDAMOM.appearance).not.toEqual(
      R6_SUPPORTING_RESIDENTS.find((resident) => resident.id === 'resident:cinnamon')?.appearance,
    );
  });
  it('gives Echo a reachable Crystal Brook route with a child-clear interaction radius', () => {
    const echo = requirePlacement('resident:echo', 'CrystalBrookScene');

    expect(echo.interactionRadius).toBeGreaterThanOrEqual(140);
    expect(echo.waypoints.length).toBeGreaterThanOrEqual(2);
    expect(echo.waypoints).toEqual(CRYSTAL_BROOK_ECHO_WAYPOINTS);
    expect(
      R6_AMBIENT_RESIDENT_PLACEMENTS.filter(
        (placement) =>
          placement.residentId === 'resident:echo' && placement.sceneKey === 'CrystalBrookScene',
      ),
    ).toHaveLength(1);
    for (const point of echo.waypoints) {
      expect(isPointBlocked(point, CRYSTAL_BROOK_MAP.colliders, 42)).toBe(false);
      expect(
        Math.hypot(
          point.x - CRYSTAL_BROOK_GROTTO_THRESHOLD.approach.x,
          point.y - CRYSTAL_BROOK_GROTTO_THRESHOLD.approach.y,
        ),
      ).toBeLessThan(260);
    }
    // Validate mid-segment traversal, not just the three static stop positions.
    for (let index = 1; index < echo.waypoints.length; index += 1) {
      const from = echo.waypoints[index - 1];
      const to = echo.waypoints[index];
      for (let fraction = 0; fraction <= 1; fraction += 0.25) {
        expect(
          isPointBlocked(
            { x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction },
            CRYSTAL_BROOK_MAP.colliders,
            42,
          ),
        ).toBe(false);
      }
    }
  });

  it('keeps Fern on the shared interactive resident runtime instead of a visual-only bridge', () => {
    const fern = requirePlacement('resident:fern', 'WhisperingWoodsScene');

    expect(fern.interactionRadius).toBeGreaterThanOrEqual(130);
    expect(fern.waypoints.length).toBeGreaterThanOrEqual(2);
  });

  it('keeps Fern beside the painted Lantern Clearing path but clear of the entire Grove ingress', () => {
    const fern = requirePlacement('resident:fern', 'WhisperingWoodsScene');
    const map = WHISPERING_WOODS_MAP;
    const endpoint = fern.waypoints.at(-1)!;
    expect(endpoint).toMatchObject({ x: 2850, y: 800 });
    const [trailFrom, trailTo] = EXPLORATION_MAIN_ROUTES.WhisperingWoodsScene.slice(-2);
    const t = (endpoint.x - trailFrom.x) / (trailTo.x - trailFrom.x);
    const centreY = trailFrom.y + (trailTo.y - trailFrom.y) * t;
    expect(Math.abs(endpoint.y - centreY)).toBeLessThan(66); // painted path half width
    const interpolate = (
      from: { x: number; y: number },
      to: { x: number; y: number },
      fraction: number,
    ) => ({
      x: from.x + (to.x - from.x) * fraction,
      y: from.y + (to.y - from.y) * fraction,
    });
    const patrol = fern.waypoints;
    const ingressStarts = [
      { x: 2745, y: 1115 }, // Woods quest's initial Lantern Clearing approach
      { x: 2860, y: 970 }, // actual patient light trail target
      FIREFLY_GROVE_STEPS, // authoritative outside arrival/return
    ];
    for (let i = 1; i < patrol.length; i++) {
      for (let sample = 0; sample <= 20; sample++) {
        const npc = interpolate(patrol[i - 1], patrol[i], sample / 20);
        expect(isPointBlocked(npc, map.colliders, 42)).toBe(false);
        for (const start of ingressStarts) {
          const path = [start, ...findClickNavigationPath(map, start, FIREFLY_GROVE_WALK_THROUGH)];
          expect(path.at(-1)).toEqual(FIREFLY_GROVE_WALK_THROUGH);
          for (let p = 1; p < path.length; p++) {
            for (let step = 0; step <= 20; step++) {
              const player = interpolate(path[p - 1], path[p], step / 20);
              // ResidentCollisionManager resumes beyond 108px. Keep an
              // additional buffer across both complete physical routes.
              expect(Math.hypot(player.x - npc.x, player.y - npc.y)).toBeGreaterThan(108);
            }
          }
        }
      }
    }
  });

  it('keeps Maple beside the bakery and the full door approach clear', () => {
    const maple = requirePlacement('resident:maple', 'SunbeamVillageScene');

    expect(maple.waypoints[0]).toMatchObject({
      x: SUNBEAM_VILLAGE_LAYOUT.buildings.bakery.x + 160,
      y: SUNBEAM_VILLAGE_LAYOUT.buildings.bakery.approach.y + 75,
    });
    expect(maple.waypoints.every(({ x, y }) => x >= 860 && x <= 1000 && y <= 1050)).toBe(true);
    const doorX = SUNBEAM_VILLAGE_LAYOUT.buildings.bakery.doorstep.x;
    // Each segment lies entirely east of the player's approach corridor, even
    // when Maple pauses because the unicorn is nearby.
    for (const point of maple.waypoints) expect(point.x - doorX).toBeGreaterThanOrEqual(160);
    expect(
      maple.waypoints.every((point) => !isPointBlocked(point, SUNBEAM_VILLAGE_MAP.colliders, 46)),
    ).toBe(true);
  });

  it('routes Tansy from the Story House edge into a readable east-plaza gathering pocket', () => {
    const tansy = requirePlacement('resident:tansy', 'SunbeamVillageScene');

    expect(tansy.waypoints).toHaveLength(3);
    expect(tansy.waypoints[0]).toMatchObject({
      x: SUNBEAM_VILLAGE_LAYOUT.buildings.library.x - 210,
      y: SUNBEAM_VILLAGE_LAYOUT.buildings.library.approach.y + 40,
    });
    expect(
      tansy.waypoints.every((point) => !isPointBlocked(point, SUNBEAM_VILLAGE_MAP.colliders, 46)),
    ).toBe(true);
  });
});

describe('R6.5 H3.11.9 cottage local life', () => {
  it('defines the three cottage owners without creating contradictory exterior clones', () => {
    for (const id of ['rosehip', 'bluebell', 'sunpetal'] as const) {
      const residentId = `resident:${id}`;
      expect(R6_SUPPORTING_RESIDENTS.find((resident) => resident.id === residentId)).toMatchObject({
        id: residentId,
      });
      expect(
        R6_AMBIENT_RESIDENT_PLACEMENTS.some(
          (placement) =>
            placement.residentId === residentId && placement.sceneKey === 'SunbeamVillageScene',
        ),
      ).toBe(false);
    }
  });
});

describe('R6.5 H3.10 playground life', () => {
  it('promotes all four playground children into the shared resident runtime at child scale', () => {
    for (const id of ['poppy', 'milo', 'lulu', 'bean'] as const) {
      expect(R6_SUPPORTING_RESIDENTS.some((resident) => resident.id === `resident:${id}`)).toBe(
        true,
      );
      const placement = requirePlacement(`resident:${id}`, 'SunbeamVillageScene');
      expect('presentationScale' in placement ? placement.presentationScale : 1).toBeLessThan(0.7);
      expect(placement.waypoints).toHaveLength(2);
      expect(
        placement.waypoints.every(
          ({ x, y }) =>
            Math.abs(x - SUNBEAM_VILLAGE_LAYOUT.playground.x) <=
              SUNBEAM_VILLAGE_LAYOUT.playground.width / 2 &&
            Math.abs(y - SUNBEAM_VILLAGE_LAYOUT.playground.y) <=
              SUNBEAM_VILLAGE_LAYOUT.playground.height / 2,
        ),
      ).toBe(true);
    }
  });

  it('provides shared Play interactions for the slide, seesaw and climbing frame', () => {
    const playgroundInteractions = R6_SMALL_WORLD_INTERACTIONS.filter((interaction) =>
      interaction.id.startsWith('world-interaction:r6-5:village-playground-'),
    );

    expect(playgroundInteractions).toHaveLength(3);
    expect(playgroundInteractions.every((interaction) => interaction.kind === 'play')).toBe(true);
    expect(playgroundInteractions.map((interaction) => interaction.actionLabel)).toEqual([
      'Play',
      'Play',
      'Play',
    ]);
  });

  it('keeps playground equipment and the five finishing shrubs collidable', () => {
    const playgroundColliders = SUNBEAM_VILLAGE_MAP.colliders.filter((collider) =>
      collider.id.startsWith('collision:playground:'),
    );

    expect(playgroundColliders.map(({ id }) => id).sort()).toEqual([
      'collision:playground:climbingFrame',
      'collision:playground:seesaw',
      'collision:playground:shrub:north-centre',
      'collision:playground:shrub:north-east',
      'collision:playground:shrub:north-east-centre',
      'collision:playground:shrub:north-west',
      'collision:playground:shrub:north-west-centre',
      'collision:playground:slide',
    ]);
  });
});

describe('R6.5 H4.10 Rainbow Meadow resident life', () => {
  it('assigns each race hub host to one spot, outside the Meadow and Village routines', () => {
    const hosts = Object.values(R6_RACE_HUB_RESIDENTS).flatMap((hub) => Object.values(hub));
    const hostIds = hosts.map(({ id }) => id);
    expect(new Set(hostIds).size).toBe(4);
    const otherPlacements = [
      ...R6_AMBIENT_RESIDENT_PLACEMENTS,
      ...R6_AMBIENT_RESIDENT_STORY_ANCHORS,
      ...VILLAGE_INTERIOR_RESIDENT_ASSIGNMENTS,
    ];
    for (const id of hostIds) {
      expect(R6_SUPPORTING_RESIDENTS.filter((resident) => resident.id === id)).toHaveLength(1);
      expect(otherPlacements.some(({ residentId }) => residentId === id)).toBe(false);
    }
  });

  it('keeps the named Meadow routines in purposeful, collision-clear pockets', () => {
    for (const residentId of [
      'resident:clover',
      'resident:breeze',
      'resident:tansy',
      'resident:maple',
      'resident:juniper',
    ] as const) {
      const placement = requirePlacement(residentId, 'RainbowMeadowScene');
      expect(placement.waypoints.length).toBeGreaterThanOrEqual(2);
      expect(
        placement.waypoints.every(
          (point) => !isPointBlocked(point, RAINBOW_MEADOW_MAP.colliders, 46),
        ),
        `${residentId} Meadow route remains clear`,
      ).toBe(true);
    }
  });

  it('keeps Juniper north of the main path and Clover beside the Race Hub approach', () => {
    const juniper = requirePlacement('resident:juniper', 'RainbowMeadowScene');
    expect(juniper.waypoints.every(({ y }) => y < 920)).toBe(true);

    const clover = requirePlacement('resident:clover', 'RainbowMeadowScene');
    expect(clover.waypoints.every(({ x }) => x > 2350 && x < 2750)).toBe(true);
    expect(clover.waypoints.every(({ y }) => y < 700)).toBe(true);
  });
});
