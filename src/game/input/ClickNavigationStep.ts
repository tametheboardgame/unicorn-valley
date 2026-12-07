// Arcade may run several physics steps before the scene can steer towards its next waypoint.
export function clickNavigationStepScale(
  dx: number,
  dy: number,
  velocityX: number,
  velocityY: number,
  seconds: number,
): number {
  const speedSquared = velocityX ** 2 + velocityY ** 2;
  if (speedSquared === 0 || seconds <= 0) return 1;
  const projectedSecondsToWaypoint = (dx * velocityX + dy * velocityY) / speedSquared;
  return Math.max(0, Math.min(1, projectedSecondsToWaypoint / seconds));
}
