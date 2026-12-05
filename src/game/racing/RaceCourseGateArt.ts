import type Phaser from 'phaser';
import { createUiText } from '../ui/UiPrimitives';
import { createRacePlate } from './RaceInterface';

export function createRaceCourseGate(
  scene: Phaser.Scene,
  x: number,
  y: number,
  name: string,
  accent: number,
): Phaser.GameObjects.Container {
  const arch = scene.add.graphics();
  arch.fillStyle(0x372344, 0.17).fillEllipse(0, -33, 235, 58);
  for (const side of [-1, 1]) {
    arch.fillStyle(0x64465e, 1).fillRoundedRect(side * 88 - 14, -137, 28, 116, 12);
    arch.fillStyle(accent, 1).fillRoundedRect(side * 88 - 9, -138, 18, 104, 8);
    arch.fillStyle(0xfff0cd, 1).fillCircle(side * 88, -40, 6);
  }
  arch.lineStyle(19, 0x64465e, 1);
  arch.beginPath();
  arch.arc(0, -135, 88, Math.PI, 2 * Math.PI, false);
  arch.strokePath();
  arch.lineStyle(12, accent, 1);
  arch.beginPath();
  arch.arc(0, -135, 88, Math.PI, 2 * Math.PI, false);
  arch.strokePath();
  const fontSize = 17;
  const label = createUiText(scene, 0, 0, name, {
    color: '#fff8ed',
    fontStyle: 'bold',
    fontSize: `${fontSize}px`,
  }).setOrigin(0.5);
  const signWidth = Math.min(196, Math.max(176, label.width + 20));
  const availableWidth = signWidth - 20;
  if (label.width > availableWidth) {
    label.setFontSize(Math.floor((fontSize * availableWidth) / label.width));
  }
  const sign = createRacePlate(scene, 0, -157, signWidth, 38, 'plum', 18);
  sign.add(label);
  return scene.add.container(x, y, [arch, sign]);
}
