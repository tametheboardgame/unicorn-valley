export const ACTIVITY_SFX_CUES = [
  'table-tap',
  'table-score',
  'mechanical-spin',
  'claw-grab',
  'golf-strike',
  'puzzle-step',
  'craft-action',
  'activity-success',
] as const;
export type ActivitySfxCue = (typeof ACTIVITY_SFX_CUES)[number];
