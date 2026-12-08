import type Phaser from 'phaser';
import { NOVA_TUTORIAL_RACE_ID, SUNRISE_SPRINT_RACE_ID } from '../../content/r3RaceIds';
import {
  BROOK_BRIDGE_RUN_RACE_ID,
  CRYSTAL_CASCADE_RACE_ID,
  GROTTO_GLOW_SPRINT_RACE_ID,
} from '../../content/r5RaceIds';
import {
  GLOWFERN_SPRINT_RACE_ID,
  MOONCAP_TRAIL_RACE_ID,
  MOSSY_HOLLOW_DASH_RACE_ID,
  PETAL_PARADE_RACE_ID,
  SHORELINE_SURGE_RACE_ID,
  STAR_DUNES_DASH_RACE_ID,
  TIDE_POOL_SURF_RACE_ID,
  MOONLIT_POINT_SURF_RACE_ID,
} from '../../content/r65RaceExpansion';
import { CRYSTAL_CUP_HUB_LAYOUT, setCrystalCupHubPlayerSpawn } from '../world/CrystalCupHubMap';
import type { MapPoint } from '../world/MapTraversal';
import { RAINBOW_RUN_HUB_LAYOUT, setRainbowRunHubPlayerSpawn } from '../world/RainbowRunHubMap';
import { BEACH_CUP_LAYOUT, setBeachCupHubPlayerSpawn } from '../world/StarlightBeachLocation';
import { setWoodsCupHubPlayerSpawn, WOODS_CUP_LAYOUT } from '../world/WhisperingWoodsMap';
import { setWorldArrivalFacing } from '../world/WorldArrivalState';
import { RIDER_CUP_EVENT_IDS } from './RaceHubCups';

export const RACE_RETURN_SCENE_REGISTRY_KEY = 'race-return-scene';

export type RaceReturnSceneKey =
  | 'RainbowRunEntryScene'
  | 'CrystalCupEntryScene'
  | 'WoodsCupEntryScene'
  | 'BeachCupEntryScene'
  | 'CrystalBrookScene'
  | 'WhisperingWoodsScene'
  | 'StarlightBeachScene';

export function setRaceReturnScene(game: Phaser.Game, sceneKey: RaceReturnSceneKey): void {
  game.registry.set(RACE_RETURN_SCENE_REGISTRY_KEY, sceneKey);
}

export function isRaceReturnSceneKey(value: unknown): value is RaceReturnSceneKey {
  return (
    value === 'WhisperingWoodsScene' ||
    value === 'StarlightBeachScene' ||
    value === 'CrystalBrookScene' ||
    value === 'CrystalCupEntryScene' ||
    value === 'WoodsCupEntryScene' ||
    value === 'BeachCupEntryScene' ||
    value === 'RainbowRunEntryScene'
  );
}

function parseRaceReturnScene(value: unknown): RaceReturnSceneKey | null {
  return isRaceReturnSceneKey(value) ? value : null;
}

export function peekRaceReturnScene(
  game: Phaser.Game,
  fallback: RaceReturnSceneKey = 'RainbowRunEntryScene',
): RaceReturnSceneKey {
  return parseRaceReturnScene(game.registry.get(RACE_RETURN_SCENE_REGISTRY_KEY)) ?? fallback;
}

export function consumeRaceReturnScene(
  game: Phaser.Game,
  fallback: RaceReturnSceneKey = 'RainbowRunEntryScene',
): RaceReturnSceneKey {
  const sceneKey = peekRaceReturnScene(game, fallback);
  game.registry.remove(RACE_RETURN_SCENE_REGISTRY_KEY);
  return sceneKey;
}

export function clearRaceReturnScene(game: Phaser.Game): void {
  game.registry.remove(RACE_RETURN_SCENE_REGISTRY_KEY);
}

export function raceReturnLabel(sceneKey: RaceReturnSceneKey): string {
  if (sceneKey === 'WhisperingWoodsScene') {
    return 'Whispering Woods';
  }
  if (sceneKey === 'StarlightBeachScene') {
    return 'Starlight Beach';
  }
  if (sceneKey === 'CrystalBrookScene') {
    return 'Crystal Brook';
  }
  if (sceneKey === 'CrystalCupEntryScene') {
    return 'Crystal Cup Raceway';
  }
  if (sceneKey === 'WoodsCupEntryScene') return 'Mooncap Grove Race Hub';
  if (sceneKey === 'BeachCupEntryScene') return 'Beach Cup Hub';
  return 'Race Hub';
}

const meadow = RAINBOW_RUN_HUB_LAYOUT;
const crystal = CRYSTAL_CUP_HUB_LAYOUT;

type RaceHubSceneKey =
  | 'RainbowRunEntryScene'
  | 'CrystalCupEntryScene'
  | 'WoodsCupEntryScene'
  | 'BeachCupEntryScene';

const HUB_GATES: Partial<
  Record<string, { scene: RaceHubSceneKey; point: MapPoint; offset?: number }>
> = {
  [NOVA_TUTORIAL_RACE_ID]: { scene: 'RainbowRunEntryScene', point: meadow.tutorialGate.approach },
  [SUNRISE_SPRINT_RACE_ID]: { scene: 'RainbowRunEntryScene', point: meadow.raceGate.approach },
  [PETAL_PARADE_RACE_ID]: {
    scene: 'RainbowRunEntryScene',
    point: meadow.expandedRaceEntries.petalParade,
  },
  [RIDER_CUP_EVENT_IDS.meadow]: {
    scene: 'RainbowRunEntryScene',
    point: meadow.expandedRaceEntries.meadowTrial,
  },
  [CRYSTAL_CASCADE_RACE_ID]: {
    scene: 'CrystalCupEntryScene',
    point: crystal.raceGate.approach,
    offset: 0,
  },
  [BROOK_BRIDGE_RUN_RACE_ID]: {
    scene: 'CrystalCupEntryScene',
    point: crystal.regionalRaceGates.bridge,
    offset: 95,
  },
  [GROTTO_GLOW_SPRINT_RACE_ID]: {
    scene: 'CrystalCupEntryScene',
    point: crystal.regionalRaceGates.grotto,
    offset: 95,
  },
  [RIDER_CUP_EVENT_IDS.crystal]: {
    scene: 'CrystalCupEntryScene',
    point: crystal.regionalRaceGates.lantern,
  },
  [MOONCAP_TRAIL_RACE_ID]: {
    scene: 'WoodsCupEntryScene',
    point: WOODS_CUP_LAYOUT.mooncap,
    offset: 95,
  },
  [MOSSY_HOLLOW_DASH_RACE_ID]: {
    scene: 'WoodsCupEntryScene',
    point: WOODS_CUP_LAYOUT.hollow,
    offset: 95,
  },
  [GLOWFERN_SPRINT_RACE_ID]: {
    scene: 'WoodsCupEntryScene',
    point: WOODS_CUP_LAYOUT.glowfern,
    offset: 95,
  },
  [SHORELINE_SURGE_RACE_ID]: {
    scene: 'BeachCupEntryScene',
    point: BEACH_CUP_LAYOUT.shoreline,
    offset: 95,
  },
  [STAR_DUNES_DASH_RACE_ID]: {
    scene: 'BeachCupEntryScene',
    point: BEACH_CUP_LAYOUT.dunes,
    offset: 95,
  },
  [TIDE_POOL_SURF_RACE_ID]: {
    scene: 'BeachCupEntryScene',
    point: BEACH_CUP_LAYOUT.tidePool,
    offset: 95,
  },
  [MOONLIT_POINT_SURF_RACE_ID]: {
    scene: 'BeachCupEntryScene',
    point: BEACH_CUP_LAYOUT.moonlit,
    offset: 95,
  },
  [RIDER_CUP_EVENT_IDS.woods]: {
    scene: 'WoodsCupEntryScene',
    point: WOODS_CUP_LAYOUT.lantern,
    offset: 95,
  },
};

export function getRaceHubReturnScene(
  courseId: string,
  fallback: RaceReturnSceneKey,
): RaceReturnSceneKey {
  return HUB_GATES[courseId]?.scene ?? fallback;
}

export function setRaceGateReturnSpawn(courseId: string, destination: string): void {
  const gate = HUB_GATES[courseId];
  if (!gate || gate.scene !== destination) return;
  const position = { x: gate.point.x, y: gate.point.y + (gate.offset ?? 76) };
  if (gate.scene === 'WoodsCupEntryScene') {
    setWoodsCupHubPlayerSpawn(position);
    setWorldArrivalFacing(gate.scene, 'up');
  } else if (gate.scene === 'BeachCupEntryScene') {
    setBeachCupHubPlayerSpawn(position);
    setWorldArrivalFacing(gate.scene, 'up');
  } else if (gate.scene === 'RainbowRunEntryScene') setRainbowRunHubPlayerSpawn(position);
  else setCrystalCupHubPlayerSpawn(position);
}
