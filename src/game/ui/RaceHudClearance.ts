/** Clearance in CSS pixels from the canvas top to the bottom of the live controls. */
export function raceHudClearance(canvasTop: number, controlsBottom?: number): number {
  if (controlsBottom === undefined || controlsBottom <= canvasTop) return 0;
  return controlsBottom - canvasTop + 8;
}
