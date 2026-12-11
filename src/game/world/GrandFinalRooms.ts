import {
  GRAND_FINAL_COMPLETED_FLAG,
  GRAND_FINAL_TROPHY_ITEM_ID,
} from '../../content/r65RaceExpansion';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import type { SaveGame } from '../save/saveSchema';
import { GRAND_FINAL_VENUE_LAYOUT } from './GrandFinalLocation';
import type { TraversalMapDefinition } from './MapTraversal';

export const GRAND_FINAL_ROOMS = {
  welcome: {
    title: 'Champions Welcome',
    entrance: { x: GRAND_FINAL_VENUE_LAYOUT.information.x, y: 610 },
    outside: { x: GRAND_FINAL_VENUE_LAYOUT.information.x, y: 666 },
    residentId: 'resident:velvet',
    exhibit: 'Village map',
  },
  clubhouse: {
    title: 'Athletes Clubhouse',
    entrance: { x: GRAND_FINAL_VENUE_LAYOUT.athletes.x, y: 1010 },
    outside: { x: GRAND_FINAL_VENUE_LAYOUT.athletes.x, y: 1066 },
    residentId: 'resident:splash',
    exhibit: 'The four Valley Cups',
  },
} as const;

export type GrandFinalRoomId = keyof typeof GRAND_FINAL_ROOMS;

export function isGrandFinalRoomId(value: unknown): value is GrandFinalRoomId {
  return value === 'welcome' || value === 'clubhouse';
}

export const GRAND_FINAL_VILLAGE_DOOR_HIT_AREA = { width: 105, height: 120, offsetY: -40 };
export const GRAND_FINAL_ROOM_EXIT = { x: 640, y: 641 };
export const GRAND_FINAL_ROOM_EXHIBIT = { x: 640, y: 320 };
export const GRAND_FINAL_ROOM_RESIDENT = { x: 338, y: 322 };

export const GRAND_FINAL_ROOM_MAP: TraversalMapDefinition = {
  width: 1280,
  height: 720,
  margin: 38,
  playerSpawn: { x: 640, y: 523 },
  colliders: [
    { id: 'back-wall', x: 640, y: 106, width: 1204, height: 158 },
    { id: 'left-wall', x: 88, y: 437, width: 100, height: 510 },
    { id: 'right-wall', x: 1192, y: 437, width: 100, height: 510 },
    { id: 'front-left-wall', x: 350, y: 642, width: 424, height: 100 },
    { id: 'front-right-wall', x: 930, y: 642, width: 424, height: 100 },
    { id: 'exhibit', x: 640, y: 226, width: 424, height: 105 },
    { id: 'resident', ...GRAND_FINAL_ROOM_RESIDENT, width: 68, height: 42 },
    { id: 'bench', x: 974, y: 314, width: 175, height: 96 },
    { id: 'planter', x: 204, y: 510, width: 66, height: 64 },
    { id: 'other-planter', x: 1076, y: 510, width: 66, height: 64 },
  ],
};

export function getClubhouseGreeting(save: SaveGame): string {
  if ((save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID] ?? 0) > 0) {
    return 'Welcome back, Champion of the Valley! That golden Cup is yours to be proud of.';
  }
  if (save.world.flags[GRAND_FINAL_COMPLETED_FLAG]) {
    return 'You finished the Grand Final! All three stages. Fancy another lap sometime?';
  }
  return 'Hello, finalist! First you gallop, then you surf, and then you drive. I’ll be cheering for you!';
}

/** The threshold supports walking straight through and tapping its doorway. */
export function createGrandFinalDoorTargets(
  id: string,
  label: string,
  actionLabel: string,
  position: InteractionTarget['position'],
  directArea: NonNullable<InteractionTarget['directArea']>,
  activate: () => void,
): InteractionTarget[] {
  const door: InteractionTarget = {
    id,
    label,
    actionLabel,
    actionKind: 'enter',
    position,
    interactionRadius: 31,
    priority: 25,
    result: { type: 'callback', activate },
  };
  return [
    { ...door, activationMode: 'automatic' },
    { ...door, id: `${id}:tap`, approachPosition: position, directArea },
  ];
}
