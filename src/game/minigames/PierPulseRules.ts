const FOUR_BUTTON_CHART = [
  [0, 0],
  [1, 2],
  [2, 1],
  [3, 3],
  [4, 0],
  [5, 1],
  [6, 3],
  [7, 2],
  [8, 1],
  [9, 3],
  [9.5, 2],
  [10.5, 0],
  [11.5, 2],
  [12, 1],
  [13, 3],
  [14, 0],
  [15, 1],
  [15.5, 2],
  [16.5, 3],
  [17, 1],
  [18, 0],
  [18.5, 3],
  [19.5, 1],
  [20.5, 2],
] as const;
const TWO_BUTTON_PATTERN = [0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0];
const THREE_BUTTON_PATTERN = [
  0, 1, 2, 1, 0, 0, 1, 2, 2, 1, 0, 1, 2, 1, 2, 0, 0, 1, 0, 2, 1, 2, 1, 0,
];

export const PIER_PULSE_BUTTONS = [2, 3, 4] as const;
export type PierPulseButtons = (typeof PIER_PULSE_BUTTONS)[number];
export const PIER_PULSE_SPEEDS = {
  Slow: { beat: 1050, lead: 3000, window: 345 },
  Normal: { beat: 825, lead: 2425, window: 260 },
  Fast: { beat: 635, lead: 1875, window: 180 },
} as const;
export type PierPulseSpeed = keyof typeof PIER_PULSE_SPEEDS;
export const PIER_PULSE_MAX_SCORE = FOUR_BUTTON_CHART.length / 2;

export interface PierPulseNote {
  lane: number;
  at: number;
  state: 'waiting' | 'hit' | 'missed';
}

export function createPierPulseChart(
  buttons: PierPulseButtons,
  speed: PierPulseSpeed,
): PierPulseNote[] {
  const { beat } = PIER_PULSE_SPEEDS[speed];
  return FOUR_BUTTON_CHART.map(([offset, lane], index) => ({
    lane: buttons === 4 ? lane : (buttons === 2 ? TWO_BUTTON_PATTERN : THREE_BUTTON_PATTERN)[index],
    at: (buttons === 4 ? offset : index) * beat,
    state: 'waiting',
  }));
}

export function hitPulseNote(
  notes: PierPulseNote[],
  lane: number,
  elapsed: number,
  window: number,
): boolean {
  const note = notes.find(
    (entry) =>
      entry.state === 'waiting' && entry.lane === lane && Math.abs(entry.at - elapsed) <= window,
  );
  if (!note) return false;
  note.state = 'hit';
  return true;
}
