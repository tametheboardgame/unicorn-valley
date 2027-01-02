import type { CollisionRectangle, MapPoint } from './MapTraversal';
import { SUNBEAM_VILLAGE_LAYOUT } from './SunbeamVillageLayout';
import { setWorldArrivalFacing } from './WorldArrivalState';

export const SUNBEAM_VILLAGE_LOCATION_ID = 'location:sunbeam-village';

export interface VillageLandmark {
  id: string;
  label: string;
  icon: string;
  position: MapPoint;
  approach: MapPoint;
}

export interface VillageEntrance {
  id: string;
  label: string;
  position: MapPoint;
  approach: MapPoint;
  direction: 'west' | 'east';
}

export interface VillageNpcMarker {
  id: string;
  label: string;
  position: MapPoint;
}

const DEFAULT_PLAYER_SPAWN = { x: 300, y: 950 } as const;
const playerSpawn: MapPoint = { ...DEFAULT_PLAYER_SPAWN };

type SpawnPoint = MapPoint | (() => MapPoint);

export function setSunbeamVillagePlayerSpawn(point: SpawnPoint): void {
  const resolved = typeof point === 'function' ? point() : point;
  playerSpawn.x = resolved.x;
  playerSpawn.y = resolved.y;
  if (resolved.x === 330 && resolved.y === 950) {
    setWorldArrivalFacing('SunbeamVillageScene', 'right');
  } else if (resolved.x === 2640 && resolved.y === 950) {
    setWorldArrivalFacing('SunbeamVillageScene', 'left');
  }
}

export function resetSunbeamVillagePlayerSpawn(): void {
  playerSpawn.x = DEFAULT_PLAYER_SPAWN.x;
  playerSpawn.y = DEFAULT_PLAYER_SPAWN.y;
}

function gateFeet(id: string, position: MapPoint, direction: 1 | -1) {
  const gate = SUNBEAM_VILLAGE_LAYOUT.gate;
  const x = position.x + direction * gate.inset;
  const board = x + direction * gate.boardX;
  const prefix = `collision:gateway:${id}`;
  // Block the uprights, leaving the sign's upper panel and walking lane clear.
  return [
    ...([-1, 1] as const).map((side) => ({
      id: `${prefix}:post:${side < 0 ? 'north' : 'south'}`,
      x: x + direction * gate.postX,
      y: position.y + side * gate.postY,
      width: 32,
      height: 58,
    })),
    ...([-1, 1] as const).map((side) => ({
      id: `${prefix}:sign:${side < 0 ? 'left' : 'right'}`,
      x: board + side * gate.footX,
      y: position.y + gate.footY,
      width: 28,
      height: 22,
    })),
  ];
}

export const SUNBEAM_VILLAGE_MAP = {
  width: SUNBEAM_VILLAGE_LAYOUT.map.width,
  height: SUNBEAM_VILLAGE_LAYOUT.map.height,
  margin: SUNBEAM_VILLAGE_LAYOUT.map.margin,
  playerSpawn,
  landmarks: [
    {
      id: 'bakery',
      label: 'Sunbeam Bakery',
      icon: '🥐',
      position: {
        x: SUNBEAM_VILLAGE_LAYOUT.buildings.bakery.x,
        y: SUNBEAM_VILLAGE_LAYOUT.buildings.bakery.y,
      },
      approach: { ...SUNBEAM_VILLAGE_LAYOUT.buildings.bakery.approach },
    },
    {
      id: 'accessory-shop',
      label: 'Twinkle & Thread',
      icon: '🎀',
      position: {
        x: SUNBEAM_VILLAGE_LAYOUT.buildings.accessoryShop.x,
        y: SUNBEAM_VILLAGE_LAYOUT.buildings.accessoryShop.y,
      },
      approach: { ...SUNBEAM_VILLAGE_LAYOUT.buildings.accessoryShop.approach },
    },
    {
      id: 'library',
      label: 'Story House',
      icon: '📚',
      position: {
        x: SUNBEAM_VILLAGE_LAYOUT.buildings.library.x,
        y: SUNBEAM_VILLAGE_LAYOUT.buildings.library.y,
      },
      approach: { ...SUNBEAM_VILLAGE_LAYOUT.buildings.library.approach },
    },
    {
      id: 'sunbeam-fountain',
      label: 'Sunbeam Fountain',
      icon: '✨',
      position: { x: SUNBEAM_VILLAGE_LAYOUT.fountain.x, y: SUNBEAM_VILLAGE_LAYOUT.fountain.y },
      approach: { ...SUNBEAM_VILLAGE_LAYOUT.fountain.approach },
    },
  ] satisfies readonly VillageLandmark[],
  entrances: [
    {
      id: 'moonflower-glade',
      label: 'Moonflower Glade',
      position: { ...SUNBEAM_VILLAGE_LAYOUT.entrances.moonflowerGlade.position },
      approach: { ...SUNBEAM_VILLAGE_LAYOUT.entrances.moonflowerGlade.approach },
      direction: 'west',
    },
    {
      id: 'rainbow-meadow',
      label: 'Rainbow Meadow',
      position: { ...SUNBEAM_VILLAGE_LAYOUT.entrances.rainbowMeadow.position },
      approach: { ...SUNBEAM_VILLAGE_LAYOUT.entrances.rainbowMeadow.approach },
      direction: 'east',
    },
  ] satisfies readonly VillageEntrance[],
  npcMarkers: [
    { id: 'willow', label: 'Willow', position: { ...SUNBEAM_VILLAGE_LAYOUT.npcPositions.willow } },
    {
      id: 'marigold',
      label: 'Marigold',
      position: { ...SUNBEAM_VILLAGE_LAYOUT.npcPositions.marigold },
    },
    { id: 'pebble', label: 'Pebble', position: { ...SUNBEAM_VILLAGE_LAYOUT.npcPositions.pebble } },
  ] satisfies readonly VillageNpcMarker[],
  colliders: [
    {
      id: 'collision:bakery',
      x: SUNBEAM_VILLAGE_LAYOUT.buildings.bakery.x,
      y: SUNBEAM_VILLAGE_LAYOUT.buildings.bakery.y,
      width: SUNBEAM_VILLAGE_LAYOUT.buildings.bakery.width,
      height: SUNBEAM_VILLAGE_LAYOUT.buildings.bakery.height,
    },
    {
      id: 'collision:accessory-shop',
      x: SUNBEAM_VILLAGE_LAYOUT.buildings.accessoryShop.x,
      y: SUNBEAM_VILLAGE_LAYOUT.buildings.accessoryShop.y,
      width: SUNBEAM_VILLAGE_LAYOUT.buildings.accessoryShop.width,
      height: SUNBEAM_VILLAGE_LAYOUT.buildings.accessoryShop.height,
    },
    {
      id: 'collision:library',
      x: SUNBEAM_VILLAGE_LAYOUT.buildings.library.x,
      y: SUNBEAM_VILLAGE_LAYOUT.buildings.library.y,
      width: SUNBEAM_VILLAGE_LAYOUT.buildings.library.width,
      height: SUNBEAM_VILLAGE_LAYOUT.buildings.library.height,
    },
    ...SUNBEAM_VILLAGE_LAYOUT.residences.map((residence) => ({
      id: `collision:residence:${residence.id}`,
      x: residence.x,
      y: residence.y,
      width: residence.width,
      height: residence.height,
    })),
    {
      id: 'collision:fountain',
      x: SUNBEAM_VILLAGE_LAYOUT.fountain.x,
      y: SUNBEAM_VILLAGE_LAYOUT.fountain.y,
      width: SUNBEAM_VILLAGE_LAYOUT.fountain.collisionWidth,
      height: SUNBEAM_VILLAGE_LAYOUT.fountain.collisionHeight,
    },
    ...Object.entries(SUNBEAM_VILLAGE_LAYOUT.playground.equipment).map(([id, equipment]) => ({
      id: `collision:playground:${id}`,
      x: equipment.collision.x,
      y: equipment.collision.y,
      width: equipment.collision.width,
      height: equipment.collision.height,
    })),
    ...SUNBEAM_VILLAGE_LAYOUT.playground.shrubs.map((shrub) => ({
      id: `collision:playground:shrub:${shrub.id}`,
      x: SUNBEAM_VILLAGE_LAYOUT.playground.x + shrub.x,
      y: SUNBEAM_VILLAGE_LAYOUT.playground.y + shrub.y,
      width: shrub.width,
      height: shrub.height,
    })),
    ...SUNBEAM_VILLAGE_LAYOUT.landscaping.highStreet.trees.map((tree) => ({
      id: `collision:landscaping:tree:${tree.id}`,
      ...tree.collision,
    })),
    ...SUNBEAM_VILLAGE_LAYOUT.landscaping.highStreet.shrubs.map((shrub) => ({
      id: `collision:landscaping:shrub:${shrub.id}`,
      ...shrub.collision,
    })),
    ...SUNBEAM_VILLAGE_LAYOUT.landscaping.flowerBeds.map((bed) => ({
      id: `collision:landscaping:flower-bed:${bed.id}`,
      ...bed.collision,
    })),
    {
      id: 'collision:village-life:notice-board',
      ...SUNBEAM_VILLAGE_LAYOUT.villageLife.noticeBoard.collision,
    },
    {
      id: 'collision:village-life:sundial',
      ...SUNBEAM_VILLAGE_LAYOUT.villageLife.sundial.collision,
    },
    {
      id: 'collision:chess-plaza:coach',
      ...SUNBEAM_VILLAGE_LAYOUT.chessPlaza.coach.collision,
    },
    {
      id: 'collision:chess-plaza:table',
      ...SUNBEAM_VILLAGE_LAYOUT.chessPlaza.table.collision,
    },
    {
      id: 'collision:chess-plaza:sign',
      ...SUNBEAM_VILLAGE_LAYOUT.chessPlaza.sign.collision,
    },
    ...SUNBEAM_VILLAGE_LAYOUT.chessPlaza.seating.map((seat) => ({
      id: `collision:chess-plaza:seat:${seat.id}`,
      ...seat.collision,
    })),
    ...SUNBEAM_VILLAGE_LAYOUT.willowGarden.fenceSegments.map((segment) => {
      const collision = 'collision' in segment ? segment.collision : segment;
      return {
        id: `collision:willow-garden:${segment.id}`,
        x: SUNBEAM_VILLAGE_LAYOUT.willowGarden.x + collision.x,
        y: SUNBEAM_VILLAGE_LAYOUT.willowGarden.y + collision.y,
        width: collision.width,
        height: collision.height,
      };
    }),
    {
      id: 'collision:willow-garden:sign',
      x:
        SUNBEAM_VILLAGE_LAYOUT.willowGarden.x +
        SUNBEAM_VILLAGE_LAYOUT.willowGarden.sign.collision.x,
      y:
        SUNBEAM_VILLAGE_LAYOUT.willowGarden.y +
        SUNBEAM_VILLAGE_LAYOUT.willowGarden.sign.collision.y,
      width: SUNBEAM_VILLAGE_LAYOUT.willowGarden.sign.collision.width,
      height: SUNBEAM_VILLAGE_LAYOUT.willowGarden.sign.collision.height,
    },
    ...SUNBEAM_VILLAGE_LAYOUT.boundaryFence.segments.map((segment) => {
      if ('collision' in segment) {
        return {
          id: `collision:village-boundary:${segment.id}`,
          ...segment.collision,
        };
      }

      return {
        id: `collision:village-boundary:${segment.id}`,
        x: segment.x,
        y: segment.y,
        width:
          segment.orientation === 'horizontal'
            ? segment.length
            : SUNBEAM_VILLAGE_LAYOUT.boundaryFence.thickness,
        height:
          segment.orientation === 'vertical'
            ? segment.length
            : SUNBEAM_VILLAGE_LAYOUT.boundaryFence.thickness,
      };
    }),
    {
      id: 'collision:village-boundary:locked-south-gate',
      x: SUNBEAM_VILLAGE_LAYOUT.boundaryFence.lockedSouthGate.x,
      y: SUNBEAM_VILLAGE_LAYOUT.boundaryFence.lockedSouthGate.y - 12,
      width: SUNBEAM_VILLAGE_LAYOUT.boundaryFence.lockedSouthGate.width,
      height: SUNBEAM_VILLAGE_LAYOUT.boundaryFence.lockedSouthGate.height,
    },
    ...gateFeet('west', SUNBEAM_VILLAGE_LAYOUT.entrances.moonflowerGlade.position, 1),
    ...gateFeet('east', SUNBEAM_VILLAGE_LAYOUT.entrances.rainbowMeadow.position, -1),
  ] satisfies readonly CollisionRectangle[],
} as const;

export type SunbeamVillageMap = typeof SUNBEAM_VILLAGE_MAP;
