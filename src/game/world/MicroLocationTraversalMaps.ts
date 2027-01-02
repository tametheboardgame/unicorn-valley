import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import type { TraversalMapDefinition } from './MapTraversal';

export const CRYSTALARIUM_TABLE = {
  id: 'grotto-crystalarium-table',
  x: 1090,
  y: 271,
  width: 188,
  height: 104,
} as const;

export const CRYSTALARIUM_TABLE_APPROACH = {
  x: CRYSTALARIUM_TABLE.x,
  y: CRYSTALARIUM_TABLE.y + CRYSTALARIUM_TABLE.height / 2 + 55,
} as const;

// Only the plinths occupy floor space. Keep the tall artwork and its tap area
// independent of the short footprint used for walking and Arcade collisions.
export const GROTTO_NOTES = {
  low: { position: { x: 390, y: 276 }, approachPosition: { x: 480, y: 361 } },
  bright: { position: { x: 640, y: 248 }, approachPosition: { x: 731, y: 332 } },
  bell: { position: { x: 890, y: 276 }, approachPosition: { x: 801, y: 361 } },
} as const;

export const GROTTO_WORKSHOP = {
  position: { x: 155, y: 258 },
  approachPosition: { x: 205, y: 335 },
  // The painted opening is centred at x155; the solid workshop ends at y265.
  // A 44px rider body therefore touches the accessible face at y287.
  doorContact: { position: { x: 155, y: 287 }, halfWidth: 60 },
  returnPosition: { x: 270, y: 335 },
} as const;
export const GROTTO_ECHO = {
  position: { x: 262, y: 500 },
  approachPosition: { x: 350, y: 518 },
} as const;
// Echo's rendered painted body/hooves occupy the near-bank floor here.
// The nameplate, transparent texture margin, horn and tail are not solid.
export const GROTTO_ECHO_FOOTPRINT = {
  id: 'grotto-echo',
  x: GROTTO_ECHO.position.x,
  y: GROTTO_ECHO.position.y,
  width: 76,
  height: 38,
} as const;
export const GROTTO_POOL = {
  position: { x: 640, y: 460 },
  approachPosition: { x: 640, y: 556 },
} as const;
export const GROTTO_EXIT = {
  position: { x: 640, y: 628 },
  approachPosition: { x: 640, y: 590 },
} as const;

export const CRYSTAL_GROTTO_MAP = {
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  margin: 70,
  walkableBounds: { x: 70, y: 225, width: 1140, height: 440 },
  playerSpawn: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 155 },
  colliders: [
    ...Object.entries(GROTTO_NOTES).map(([note, { position }]) => ({
      id: `grotto-${note}-crystal`,
      x: position.x,
      y: position.y - 18,
      width: note === 'low' ? 116 : 98,
      height: 72,
    })),
    { id: 'grotto-pool', ...GROTTO_POOL.position, width: 356, height: 54 },
    { id: 'grotto-pool-rim', ...GROTTO_POOL.position, width: 294, height: 86 },
    { id: 'grotto-pool-centre', ...GROTTO_POOL.position, width: 184, height: 104 },
    { id: 'grotto-hornsmith', x: GROTTO_WORKSHOP.position.x, y: 226, width: 158, height: 78 },
    GROTTO_ECHO_FOOTPRINT,
    CRYSTALARIUM_TABLE,
  ],
} satisfies TraversalMapDefinition;

// Touch the painted landmark, then walk to the clear bank beside it.
export const FIREFLY_GROVE_EXIT_THRESHOLD = { x: GAME_WIDTH / 2, y: 610 } as const;
export const GROVE_STOPS = {
  'friendly-tree': {
    directArea: { width: 176, height: 247, offsetY: -28 },
    approachPosition: { x: 211, y: 336 },
    position: { x: 335, y: 330 },
    interactionRadius: 150,
  },
  heart: {
    directArea: { width: 192, height: 185, offsetY: -12 },
    approachPosition: { x: 951, y: 315 },
    position: { x: 825, y: 315 },
    interactionRadius: 150,
  },
  pool: {
    directArea: { width: 484, height: 127, offsetY: 0 },
    approachPosition: { x: 620, y: 578 },
    position: { x: 620, y: 470 },
    interactionRadius: 145,
  },
} as const;
export const FIREFLY_GROVE_MAP = {
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  margin: 65,
  playerSpawn: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 150 },
  colliders: [
    { id: 'grove-upper-edge', x: GAME_WIDTH / 2, y: 92, width: GAME_WIDTH, height: 46 },
    { id: 'grove-friendly-tree', x: 335, y: 340, width: 105, height: 300 },
    { id: 'grove-lantern-plant', x: 825, y: 340, width: 170, height: 96 },
    { id: 'grove-pool', x: 620, y: 470, width: 570, height: 130 },
  ],
} satisfies TraversalMapDefinition;
