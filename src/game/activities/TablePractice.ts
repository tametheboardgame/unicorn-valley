import type Phaser from 'phaser';
import type { ArcadeDirection } from '../minigames/ArcadeKeyboardControls';
import type { ArcadeLayout } from '../minigames/ArcadeLayout';

// Ready screen only. Keep the existing cabinet button gestures and IDs.
export type PracticeStep = 0 | 1 | 2;
export function nextStep(step: PracticeStep, direction: ArcadeDirection) {
  if (direction === 'left') return step === 0 ? 2 : step === 1 ? 0 : 1;
  if (direction === 'right') return step === 2 ? 0 : step === 1 ? 2 : 1;
  return step;
}
export function practiceRow(
  view: Pick<ArcadeLayout, 'width' | 'touch' | 'ratio'>,
  centreY: number,
  current: PracticeStep,
  labels: readonly [string, string, string],
  make: (
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    index: PracticeStep,
    selected: boolean,
  ) => Phaser.GameObjects.GameObject[],
) {
  const { width, touch, ratio } = view;
  const stride = Math.min(225 * ratio, (width - 22) / 3);
  return ([0, 1, 2] as const).flatMap((i) =>
    make(width / 2 + (i - 1) * stride, centreY, stride - 9, touch, labels[i], i, current === i),
  );
}
