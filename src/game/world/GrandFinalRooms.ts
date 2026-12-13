import {
  GRAND_FINAL_COMPLETED_FLAG,
  GRAND_FINAL_TROPHY_ITEM_ID,
} from '../../content/r65RaceExpansion';
import { ownsChampionUnicart } from '../economy/ChampionshipVillageShopService';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import type { SaveGame } from '../save/saveSchema';
import { GRAND_FINAL_BUILDING_FOOTPRINTS } from './GrandFinalLocation';
import type { TraversalMapDefinition } from './MapTraversal';

export const GRAND_FINAL_ROOMS = {
  welcome: {
    title: 'Champions Welcome',
    entrance: { x: GRAND_FINAL_BUILDING_FOOTPRINTS.welcome.x, y: 610 },
    outside: { x: GRAND_FINAL_BUILDING_FOOTPRINTS.welcome.x, y: 666 },
    residentId: 'resident:velvet',
    exhibit: 'Village map',
  },
  clubhouse: {
    title: 'Athletes Clubhouse',
    entrance: { x: GRAND_FINAL_BUILDING_FOOTPRINTS.clubhouse.x, y: 1010 },
    outside: { x: GRAND_FINAL_BUILDING_FOOTPRINTS.clubhouse.x, y: 1066 },
    residentId: 'resident:splash',
    exhibit: 'The four Valley Cups',
  },
  cafe: {
    title: 'Victory Café',
    entrance: { x: GRAND_FINAL_BUILDING_FOOTPRINTS.cafe.x, y: 1010 },
    outside: { x: GRAND_FINAL_BUILDING_FOOTPRINTS.cafe.x, y: 1066 },
    residentId: 'resident:cinnamon',
    exhibit: 'Festival treats',
  },
  showroom: {
    title: 'Unicart Showroom',
    entrance: { x: GRAND_FINAL_BUILDING_FOOTPRINTS.showroom.x, y: 610 },
    outside: { x: GRAND_FINAL_BUILDING_FOOTPRINTS.showroom.x, y: 666 },
    residentId: 'resident:bean',
    exhibit: 'The festival Unicarts',
  },
} as const;

export type GrandFinalRoomId = keyof typeof GRAND_FINAL_ROOMS;
export const GRAND_FINAL_ROOM_IDS = Object.keys(GRAND_FINAL_ROOMS) as GrandFinalRoomId[];

export function isGrandFinalRoomId(value: unknown): value is GrandFinalRoomId {
  return typeof value === 'string' && Object.hasOwn(GRAND_FINAL_ROOMS, value);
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

function getClubhouseGreeting(save: SaveGame): string {
  if ((save.inventory.itemQuantities[GRAND_FINAL_TROPHY_ITEM_ID] ?? 0) > 0) {
    return 'Welcome back, Champion of the Valley! That golden Cup is yours to be proud of.';
  }
  if (save.world.flags[GRAND_FINAL_COMPLETED_FLAG]) {
    return 'You finished the Grand Final! All three stages. Fancy another lap sometime?';
  }
  return 'Hello, finalist! First you gallop, then you surf, and then you drive. I’ll be cheering for you!';
}

export function getGrandFinalRoomContent(room: GrandFinalRoomId, save: SaveGame) {
  const hasChampionUnicart = ownsChampionUnicart(save);
  const wayfinding =
    'The stadium is north, past the big gold trophy. The Return Express is south, at the station.';
  switch (room) {
    case 'welcome':
      return {
        inspect: wayfinding,
        greet: `Welcome to the village! ${wayfinding}`,
        hasChampionUnicart,
      };
    case 'clubhouse':
      return {
        inspect:
          'Four Cups, four places: Rainbow Meadow, Crystal Brook, Whispering Woods and Starlight Beach. Finish all sixteen events to ride the Express.',
        greet: getClubhouseGreeting(save),
        hasChampionUnicart,
      };
    case 'cafe':
      return {
        inspect:
          'Berry buns, star biscuits and pink lemonade. Which would you pick for a race-day picnic?',
        greet:
          'Hello, racer! I brought berry buns from Sunbeam Bakery. Take a breather before the next race.',
        hasChampionUnicart,
      };
    case 'showroom':
      return {
        inspect: hasChampionUnicart
          ? 'That’s the Champion Unicart you earned at the Grand Final. It’s already in your Bag. Visit Bean to change the paint and accessories.'
          : 'Here are the Blossom, Crystal and Golden display karts. Win the Valley Grand Final and your Champion Unicart will take pride of place beside them.',
        greet: hasChampionUnicart
          ? 'Welcome back, Champion! I’ve put your Unicart on display so you can have a proper look.'
          : 'Which colour would you choose? I like the purple one. First place in the Grand Final earns the Champion Unicart.',
        hasChampionUnicart,
      };
  }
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
