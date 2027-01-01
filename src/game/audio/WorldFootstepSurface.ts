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

/** The beach's existing rendered/physical surface classifier and village's
 * canonical layout anchor these cues. Unknown/non-world scenes stay silent.
 */
export function worldFootstepSurface(sceneKey: string, point: FootstepPoint): HoofCue | null {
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
