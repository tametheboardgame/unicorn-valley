// Shared logical geometry for the canvas rows and the native DOM controls.
// The picker must remain clear of its caption even at compact canvas scales.
export const MUSIC_SETTINGS_LAYOUT = {
  chosenTop: 195,
  sceneTop: 216,
  gap: 16,
  trackHeight: 136,
  volumeHeight: 116,
  labelOffset: 20,
  controlRegionTop: 38,
  controlBottomInset: 12,
} as const;

export function musicSettingsControlTop(
  rowCenter: number,
  rowHeight: number,
  controlHeight: number,
  canvasScale: number,
): number {
  const effectiveHeight = controlHeight / Math.min(1, Math.max(0.01, canvasScale));
  const top = rowCenter - rowHeight / 2;
  const regionTop =
    rowHeight === MUSIC_SETTINGS_LAYOUT.trackHeight ? 52 : MUSIC_SETTINGS_LAYOUT.controlRegionTop;
  const center = (regionTop + rowHeight - MUSIC_SETTINGS_LAYOUT.controlBottomInset) / 2;
  return top + center - effectiveHeight / 2;
}
