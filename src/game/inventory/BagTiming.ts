import type { AccessibilitySettings } from '../accessibility/AccessibilitySettings';

export function bagDuration(settings: AccessibilitySettings, closing: boolean) {
  return settings.instantBag || settings.reducedMotion ? 0 : closing ? 480 : 820;
}

function ease(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

export function bagPose(progress: number, closing: boolean) {
  const t = closing ? 1 - progress : progress;
  return {
    size: ease(t / 0.34),
    bow: ease((t - 0.17) / 0.57),
    flash: Math.sin(Math.PI * ease(t / 0.54)),
    sparkle: t,
  };
}
