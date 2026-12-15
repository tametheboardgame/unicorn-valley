export interface CameraOffset {
  x: number;
  y: number;
}

export const GALLOP_LOOK_AHEAD_PX = 48;

/** A bounded screen-space lead, independent of the frame rate and camera zoom. */
export function stepExplorationCameraOffset(
  previous: CameraOffset,
  velocity: CameraOffset,
  galloping: boolean,
  zoom: number,
  deltaMs: number,
): CameraOffset {
  const safeZoom = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  const maxLead = GALLOP_LOOK_AHEAD_PX / safeZoom;
  const speed = Math.hypot(velocity.x, velocity.y);
  const lead = galloping ? Math.min(maxLead, (speed / 480) * maxLead) : 0;
  const targetX = speed > 0 ? (-velocity.x / speed) * lead : 0;
  const targetY = speed > 0 ? (-velocity.y / speed) * lead : 0;
  const delta = Number.isFinite(deltaMs) ? Math.max(0, Math.min(deltaMs, 100)) : 1000 / 60;
  const response = 1 - Math.exp(-delta / 100);
  const x = previous.x + (targetX - previous.x) * response;
  const y = previous.y + (targetY - previous.y) * response;
  const length = Math.hypot(x, y);
  const limit = length > maxLead ? maxLead / length : 1;
  return { x: x * limit, y: y * limit };
}
