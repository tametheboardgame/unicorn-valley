// Stable lightweight save identity and platform coordinates; no scene imports.
export const GRAND_FINAL_VENUE_LOCATION_ID = 'location:grand-final-venue';
export const GRAND_FINAL_PLATFORM_BOARD_POINT = { x: 1580, y: 326 } as const;
export const GRAND_FINAL_STATION_RETURN_POINT = { x: 1580, y: 380 } as const;
export const GRAND_FINAL_VENUE_LAYOUT = {
  spawn: { x: 300, y: 555 },
  returnTrain: { x: 205, y: 610 },
  startGate: { x: 640, y: 320 },
  trophy: { x: 640, y: 475, width: 172, height: 92 },
} as const;
