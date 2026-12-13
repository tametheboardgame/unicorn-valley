export const PIER_PULSE_CHART = [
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
export const PIER_PULSE_MAX_SCORE = PIER_PULSE_CHART.length / 2;
export const PIER_PULSE_LEAD_MS = 1850;

export interface PierPulseNote {
  lane: number;
  at: number;
  state: 'waiting' | 'hit' | 'missed';
}

export function createPierPulseChart(practice: boolean): PierPulseNote[] {
  const beat = practice ? 790 : 610;
  return PIER_PULSE_CHART.map(([offset, lane]) => ({ lane, at: offset * beat, state: 'waiting' }));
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
