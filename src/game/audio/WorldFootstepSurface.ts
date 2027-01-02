import {
  CRYSTAL_BROOK_ICE_BRIDGES,
  CRYSTAL_BROOK_REFLECTION_FEEDER,
  CRYSTAL_BROOK_REFLECTION_STONES,
  CRYSTAL_BROOK_WATERCOURSE,
} from '../world/CrystalBrookMap';
import { RAINBOW_MEADOW_LAYOUT } from '../world/RainbowMeadowMap';
import { MOONFLOWER_GLADE_MAP } from '../world/MoonflowerGladeMap';
import { beachSurfaceSpeedAt } from '../world/BeachSurfaceGeometry';
import { SUNBEAM_VILLAGE_LAYOUT } from '../world/SunbeamVillageLayout';
import type { FootstepPoint } from './FootstepCadence';
import type { HoofCue } from './WorldSoundEffects';

const GRASS_SCENES = new Set([
  'MoonflowerGladeScene',
  'MoonflowerPatchScene',
  'RainbowMeadowScene',
  'WindmillLookoutScene',
  'CrystalBrookScene',
  'WhisperingWoodsScene',
  'FireflyGroveScene',
  'HollowTreeNookScene',
  'RainbowRunEntryScene',
  'CrystalCupEntryScene',
  'WoodsCupEntryScene',
]);
const WOOD_SCENES = new Set([
  'CottageInteriorScene',
  'VillageInteriorScene',
  'R6VillageInteriorScene',
  'StarlightArcadeScene',
  'GrandFinalExpressScene',
  'GrandFinalRoomScene',
]);
const STONE_SCENES = new Set(['CrystalGrottoScene', 'HornsmithWorkshopScene']);
const VILLAGE_ROUTES = SUNBEAM_VILLAGE_LAYOUT.pathNetwork;
const PAVED_ROUTES = [
  ...VILLAGE_ROUTES.mainApproaches.map((points) => ({ points, radius: 63 })),
  ...VILLAGE_ROUTES.shopBranches.map((points) => ({ points, radius: 38 })),
  { points: VILLAGE_ROUTES.willowBranch, radius: 38 },
  { points: VILLAGE_ROUTES.southernRoad, radius: 42 },
  ...VILLAGE_ROUTES.residentialSideRoads.map((points) => ({ points, radius: 34 })),
  ...VILLAGE_ROUTES.residentialBranches.map((points) => ({ points, radius: 31 })),
  { points: VILLAGE_ROUTES.chessPlazaBranch, radius: 36 },
];

function distanceToSegment(point: FootstepPoint, from: FootstepPoint, to: FootstepPoint): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const t = Math.max(
    0,
    Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy || 1)),
  );
  return Math.hypot(point.x - from.x - dx * t, point.y - from.y - dy * t);
}

function inPlaza(
  point: FootstepPoint,
  plaza: { centre: FootstepPoint; width: number; height: number },
): boolean {
  return (
    Math.hypot(
      (point.x - plaza.centre.x) / (plaza.width / 2),
      (point.y - plaza.centre.y) / (plaza.height / 2),
    ) <= 1
  );
}

function pointInsidePolygon(point: FootstepPoint, vertices: readonly FootstepPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const a = vertices[i];
    const b = vertices[j];
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
}

function onBrookBridge(point: FootstepPoint): boolean {
  return CRYSTAL_BROOK_ICE_BRIDGES.some(({ centre, angle, length, deckWidth }) => {
    const radians = (angle * Math.PI) / 180;
    const dx = point.x - centre.x;
    const dy = point.y - centre.y;
    const along = dx * Math.cos(radians) + dy * Math.sin(radians);
    const across = -dx * Math.sin(radians) + dy * Math.cos(radians);
    return Math.abs(along) <= length / 2 && Math.abs(across) <= deckWidth / 2;
  });
}

/** Use canonical rendered water geometry; bridges/stepping stones have dry feet. */
function inBrookWater(point: FootstepPoint): boolean {
  const river = CRYSTAL_BROOK_WATERCOURSE;
  const feeder = CRYSTAL_BROOK_REFLECTION_FEEDER;
  return (
    river.some(
      (to, i) =>
        i > 0 &&
        distanceToSegment(point, river[i - 1], to) <=
          Math.min(to.innerWidth, river[i - 1].innerWidth) / 2,
    ) ||
    feeder.points.some(
      (to, i) =>
        i > 0 && distanceToSegment(point, feeder.points[i - 1], to) <= feeder.innerWidth / 2,
    )
  );
}

/** The beach's existing rendered/physical surface classifier and village's
 * canonical layout anchor these cues. Unknown/non-world scenes stay silent.
 */
export function worldFootstepSurface(sceneKey: string, point: FootstepPoint): HoofCue | null {
  if (sceneKey === 'RainbowMeadowScene') {
    // Same hoof point used by the visible wading ripple in the Meadow.
    const hooves = { x: point.x, y: point.y + 18 };
    const area = RAINBOW_MEADOW_LAYOUT.crystalBrookGatewayArea;
    if (
      area.steppingStones.some(({ x, y, width, height, angle }) => {
        const radians = (angle * Math.PI) / 180;
        const dx = hooves.x - x;
        const dy = hooves.y - y;
        const localX = dx * Math.cos(radians) + dy * Math.sin(radians);
        const localY = -dx * Math.sin(radians) + dy * Math.cos(radians);
        return Math.hypot(localX / (width / 2), localY / (height / 2)) <= 1;
      })
    )
      return 'hoof-stone';
    if (
      pointInsidePolygon(hooves, area.pool.shoreline) ||
      area.outletStream.points.some(
        (to, i) =>
          i > 0 &&
          distanceToSegment(hooves, area.outletStream.points[i - 1], to) <=
            area.outletStream.innerWidth / 2,
      )
    )
      return 'hoof-water';
  }
  if (sceneKey === 'CrystalBrookScene') {
    if (
      onBrookBridge(point) ||
      CRYSTAL_BROOK_REFLECTION_STONES.some(
        (stone) => Math.hypot(point.x - stone.x, point.y - stone.y) <= 27,
      )
    )
      return 'hoof-stone';
    if (inBrookWater(point)) return 'hoof-water';
  }
  if (sceneKey === 'MoonflowerGladeScene') {
    // Stream banks are blocked in the Glade; its allowed crossing is a dry bridge.
    const bridge = MOONFLOWER_GLADE_MAP.bridge;
    if (
      Math.abs(point.x - bridge.x) <= bridge.width / 2 &&
      Math.abs(point.y - bridge.y) <= bridge.walkableHeight / 2
    )
      return 'hoof-wood';
  }
  if (sceneKey === 'SunbeamVillageScene') {
    const paved =
      inPlaza(point, SUNBEAM_VILLAGE_LAYOUT.plaza) ||
      inPlaza(point, SUNBEAM_VILLAGE_LAYOUT.chessPlaza) ||
      PAVED_ROUTES.some(({ points, radius }) =>
        points.some((to, i) => i > 0 && distanceToSegment(point, points[i - 1], to) <= radius),
      );
    return paved ? 'hoof-stone' : 'hoof-grass';
  }
  if (sceneKey === 'StarlightBeachScene')
    return beachSurfaceSpeedAt(point) === 1 ? 'hoof-wood' : 'hoof-sand';
  if (sceneKey === 'BeachCupEntryScene') return 'hoof-sand';
  if (STONE_SCENES.has(sceneKey)) return 'hoof-stone';
  if (WOOD_SCENES.has(sceneKey)) return 'hoof-wood';
  if (GRASS_SCENES.has(sceneKey)) return 'hoof-grass';
  return null;
}
