// Authored championship village coordinates. The save identity is shared with Continue
// without loading the venue layout or travel implementation at startup.
export { GRAND_FINAL_VENUE_LOCATION_ID } from '../../content/r65RaceExpansion';
export const GRAND_FINAL_PLATFORM_BOARD_POINT = { x: 1580, y: 326 } as const;
export const GRAND_FINAL_STATION_RETURN_POINT = { x: 1580, y: 380 } as const;

export const GRAND_FINAL_VENUE_LAYOUT = {
  width: 1920,
  height: 1520,
  spawn: { x: 960, y: 1200 },
  returnTrain: { x: 960, y: 1290 },
  startGate: { x: 960, y: 310 },
  trophy: { x: 960, y: 730, width: 288, height: 184 },
  showroom: { x: 1560, y: 690 },
  trophyApproach: { x: 960, y: 880 },
  information: { x: 360, y: 640 },
  cafe: { x: 360, y: 1040 },
  athletes: { x: 1560, y: 1040 },
} as const;

// The painted façades and the solid world use these same building footprints.
export const GRAND_FINAL_BUILDING_FOOTPRINTS = {
  welcome: { id: 'information-building', x: 360, y: 455, width: 420, height: 220 },
  showroom: { id: 'unicart-showroom', x: 1560, y: 455, width: 420, height: 220 },
  cafe: { id: 'festival-cafe', x: 360, y: 855, width: 420, height: 220 },
  clubhouse: { id: 'athletes-clubhouse', x: 1560, y: 855, width: 420, height: 220 },
} as const;

export const GRAND_FINAL_TREES = [
  { x: 96, y: 375 },
  { x: 96, y: 790 },
  { x: 96, y: 1180 },
  { x: 1824, y: 375 },
  { x: 1824, y: 790 },
  { x: 1824, y: 1180 },
] as const;

export const GRAND_FINAL_FLOWER_BEDS = [
  { x: 96, y: 525 },
  { x: 96, y: 1000 },
  { x: 1824, y: 525 },
  { x: 1824, y: 1000 },
] as const;

export const GRAND_FINAL_VENUE_MAP = {
  width: GRAND_FINAL_VENUE_LAYOUT.width,
  height: GRAND_FINAL_VENUE_LAYOUT.height,
  margin: 40,
  playerSpawn: GRAND_FINAL_VENUE_LAYOUT.spawn,
  colliders: [
    { id: 'stadium', x: 960, y: 110, width: 1840, height: 200 },
    { id: 'stadium-west-pier', x: 680, y: 235, width: 90, height: 115 },
    { id: 'stadium-east-pier', x: 1240, y: 235, width: 90, height: 115 },
    { id: 'trophy-pedestal', ...GRAND_FINAL_VENUE_LAYOUT.trophy },
    GRAND_FINAL_BUILDING_FOOTPRINTS.welcome,
    GRAND_FINAL_BUILDING_FOOTPRINTS.showroom,
    { id: 'unicart-display', x: 1560, y: 579, width: 400, height: 100 },
    GRAND_FINAL_BUILDING_FOOTPRINTS.cafe,
    GRAND_FINAL_BUILDING_FOOTPRINTS.clubhouse,
    { id: 'railway-track', x: 960, y: 1435, width: 1920, height: 170 },
    ...GRAND_FINAL_TREES.map((point, index) => ({
      id: `tree-${index}`,
      ...point,
      width: 70,
      height: 48,
    })),
    ...GRAND_FINAL_FLOWER_BEDS.map((point, index) => ({
      id: `flower-bed-${index}`,
      ...point,
      width: 96,
      height: 54,
    })),
  ],
} as const;
