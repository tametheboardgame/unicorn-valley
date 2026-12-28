import { BROOK_BRIDGE_RUN_RACE_ID, GROTTO_GLOW_SPRINT_RACE_ID } from '../../content/r5RaceIds';
import {
  BEACH_ADDITIONAL_RACE_EVENTS,
  GLOWFERN_SPRINT_RACE_ID,
  GRAND_FINAL_RACE_ID,
  MOSSY_HOLLOW_DASH_RACE_ID,
  RIDER_TRAIL_EVENTS,
} from '../../content/r65RaceExpansion';
import type { SceneKey } from '../scenes/SceneManifest';
import { REEL_CABINETS } from './StarlightReelsRules';

export const MINI_GAME_IDS = {
  rainbowRunRacing: 'rainbow-run-racing',
  rainbowDisc: 'rainbow-disc',
  sunbeamChess: 'sunbeam-chess',
  wobblyCake: 'wobbly-cake',
  fireflyLantern: 'firefly-lantern',
  pondLeap: 'pond-leap',
  pearlPitch: 'pearl-pitch',
  starlightReels: 'starlight-reels',
  cloudClaw: 'cloud-claw',
  pierPuck: 'pier-puck',
  tidepoolBilliards: 'tidepool-billiards',
  critterCrossing: 'critter-crossing',
  pierPulse: 'pier-pulse',
  lanternDarts: 'lantern-darts',
  moonlightMaze: 'moonlight-maze',
  moonbeamGolf: 'moonbeam-golf',
  coralBeachcombing: 'coral-beachcombing',
  crystalarium: 'crystalarium',
} as const;

export type MiniGameId = (typeof MINI_GAME_IDS)[keyof typeof MINI_GAME_IDS];
export type MiniGameGroup = 'sport' | 'puzzle' | 'making' | 'exploration' | 'race' | 'other';
export type MiniGameAvailability = 'always' | 'explicit-unlock';
export type MiniGameWorldPlacement = 'placed' | 'unplaced';
export type MiniGameSandboxSideEffects = 'none' | 'isolated-records';

export interface MiniGameVariantDefinition {
  id: string;
  title: string;
  justGamesVisible: boolean;
  sceneKey?: SceneKey;
}

export interface MiniGameDefinition {
  id: MiniGameId;
  sceneKey: SceneKey;
  title: string;
  description: string;
  group: MiniGameGroup;
  order: number;
  variants: readonly MiniGameVariantDefinition[];
  justGames: {
    visible: boolean;
    availability: MiniGameAvailability;
  };
  world: {
    placement: MiniGameWorldPlacement;
  };
  sandbox: {
    sideEffects: MiniGameSandboxSideEffects;
  };
}

export const MINI_GAME_CATALOGUE = [
  {
    id: MINI_GAME_IDS.rainbowRunRacing,
    sceneKey: 'RaceScene',
    title: 'Racing',
    description:
      'Choose a Cup unlocked in your Adventure and practise its races and riding trails.',
    group: 'race',
    order: 10,
    variants: [
      {
        id: 'race-course:rainbow-run-sunrise-sprint',
        title: 'Sunrise Sprint',
        justGamesVisible: true,
      },
      {
        id: 'race-course:rainbow-meadow-petal-parade',
        title: 'Petal Parade',
        justGamesVisible: true,
      },
      {
        id: 'race-course:crystal-brook-crystal-cascade',
        title: 'Crystal Cascade',
        justGamesVisible: true,
      },
      {
        id: 'race-course:whispering-woods-mooncap-trail',
        title: 'Mooncap Trail',
        justGamesVisible: true,
      },
      {
        id: 'race-course:starlight-beach-shoreline-surge',
        title: 'Shoreline Surge',
        justGamesVisible: true,
      },
      ...Object.values(RIDER_TRAIL_EVENTS).map((trail) => ({
        ...trail,
        justGamesVisible: true,
        sceneKey: 'RiderTrialScene' as const,
      })),
      { id: GROTTO_GLOW_SPRINT_RACE_ID, title: 'Grotto Glow Sprint', justGamesVisible: true },
      { id: BROOK_BRIDGE_RUN_RACE_ID, title: 'Brook Bridge Run', justGamesVisible: true },
      { id: MOSSY_HOLLOW_DASH_RACE_ID, title: 'Mossy Hollow Dash', justGamesVisible: true },
      { id: GLOWFERN_SPRINT_RACE_ID, title: 'Glowfern Sprint', justGamesVisible: true },
      ...BEACH_ADDITIONAL_RACE_EVENTS.map(({ id, title }) => ({
        id,
        title,
        justGamesVisible: true,
      })),
      {
        id: GRAND_FINAL_RACE_ID,
        title: 'Valley Grand Final',
        justGamesVisible: true,
        sceneKey: 'GrandFinalRaceScene',
      },
    ],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.rainbowDisc,
    sceneKey: 'RainbowDiscActivityScene',
    title: 'Rainbow Disc',
    description: 'Pass the disc through open lanes or practise your throws.',
    group: 'sport',
    order: 20,
    variants: [
      { id: 'match', title: 'Match', justGamesVisible: true },
      { id: 'practice', title: 'Practice', justGamesVisible: true },
    ],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.sunbeamChess,
    sceneKey: 'ChessPlazaActivityScene',
    title: 'Sunbeam Chess',
    description: 'Play a friendly game of chess in the village.',
    group: 'puzzle',
    order: 30,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.wobblyCake,
    sceneKey: 'MapleBakingActivityScene',
    title: 'Wobbly Cake',
    description: 'Measure, stir, stack and decorate a gloriously wobbly cake.',
    group: 'making',
    order: 40,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.fireflyLantern,
    sceneKey: 'FireflyLanternScene',
    title: 'Firefly Lantern',
    description: 'Guide glowing fireflies safely into the lantern.',
    group: 'other',
    order: 50,
    variants: [
      { id: 'normal', title: 'Normal', justGamesVisible: true },
      { id: 'multicolour', title: 'Multicolour', justGamesVisible: true },
      { id: 'endless', title: 'Endless', justGamesVisible: true },
    ],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.pondLeap,
    sceneKey: 'PondLeapActivityScene',
    title: 'Lily Pad Leap',
    description: 'Time each jump and help the pond frog cross the lily pads.',
    group: 'other',
    order: 60,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.crystalarium,
    sceneKey: 'CrystalariumActivityScene',
    title: 'Crystalarium',
    description: 'Grow, merge and tune crystals through five chapters of musical patterns.',
    group: 'puzzle',
    order: 65,
    variants: [
      { id: 'opening-melody', title: 'Opening melody', justGamesVisible: false },
      { id: 'resonance-patterns', title: 'Resonance garden', justGamesVisible: true },
    ],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.pearlPitch,
    sceneKey: 'PearlPitchScene',
    title: 'Pearl Pitch',
    description: 'Line up pearls with a drifting ring and time your pitch.',
    group: 'sport',
    order: 75,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.starlightReels,
    sceneKey: 'StarlightReelsScene',
    title: 'Starlight Reels',
    description: 'Stop three reels to match symbols across the rows.',
    group: 'other',
    order: 76,
    variants: REEL_CABINETS.map(({ variantId, level }) => ({
      id: variantId,
      title: level,
      justGamesVisible: true,
    })),
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.cloudClaw,
    sceneKey: 'CloudClawScene',
    title: 'Cloud Claw',
    description: 'Aim the claw and scoop up soft toys in three grabs.',
    group: 'other',
    order: 77,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.pierPuck,
    sceneKey: 'PierPuckScene',
    title: 'Pier Puck',
    description: 'Slide your mallet, bank the puck off the rails and score three goals.',
    group: 'sport',
    order: 78,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.tidepoolBilliards,
    sceneKey: 'TidepoolBilliardsScene',
    title: 'Tidepool Billiards',
    description: 'Line up your cue and pocket three coloured balls.',
    group: 'sport',
    order: 79,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.pierPulse,
    sceneKey: 'PierPulseScene',
    title: 'Pier Pulse',
    description: 'Hit approaching notes at the gold line in four rhythm lanes.',
    group: 'other',
    order: 80,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.lanternDarts,
    sceneKey: 'LanternDartsScene',
    title: 'Lantern Darts',
    description: 'Lock your angle and time the force for five soft darts.',
    group: 'sport',
    order: 81,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.moonlightMaze,
    sceneKey: 'MoonlightMazeScene',
    title: 'Moonlight Maze',
    description: 'Rescue cloud critters across three mazes and collect power-ups.',
    group: 'puzzle',
    order: 82,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.moonbeamGolf,
    sceneKey: 'MoonbeamGolfScene',
    title: 'Moonbeam Mini Golf',
    description: 'Putt through six seaside greens solo or pass the tablet for up to ten players.',
    group: 'sport',
    order: 83,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.critterCrossing,
    sceneKey: 'CritterCrossingScene',
    title: 'Critter Crossing',
    description: 'Switch bridges and collect stars across ten levels with three friends.',
    group: 'puzzle',
    order: 84,
    variants: [],
    justGames: { visible: true, availability: 'explicit-unlock' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
  {
    id: MINI_GAME_IDS.coralBeachcombing,
    sceneKey: 'CoralBeachcombingActivityScene',
    title: 'Coral Beachcombing',
    description: 'Search the shore for shells, shapes and seaside discoveries.',
    group: 'exploration',
    order: 70,
    variants: [],
    justGames: { visible: true, availability: 'always' },
    world: { placement: 'placed' },
    sandbox: { sideEffects: 'none' },
  },
] as const satisfies readonly MiniGameDefinition[];

const MINI_GAME_BY_ID = new Map<MiniGameId, MiniGameDefinition>(
  MINI_GAME_CATALOGUE.map((definition) => [definition.id, definition] as const),
);

export function isMiniGameId(value: string): value is MiniGameId {
  return MINI_GAME_BY_ID.has(value as MiniGameId);
}

export function getMiniGameDefinition(id: MiniGameId): MiniGameDefinition {
  const definition = MINI_GAME_BY_ID.get(id);
  if (!definition) {
    throw new Error(`Unknown mini-game id: ${id}`);
  }
  return definition;
}

export function getJustGamesDefinitions(): MiniGameDefinition[] {
  return MINI_GAME_CATALOGUE.filter((definition) => definition.justGames.visible)
    .slice()
    .sort((left, right) => left.order - right.order);
}

export function isMiniGameVariant(definition: MiniGameDefinition, variantId: string): boolean {
  return definition.variants.some((variant) => variant.id === variantId);
}
