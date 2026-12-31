import type Phaser from 'phaser';
import { gladeArt } from './GladeArt';
import { MOONFLOWER_GLADE_MAP } from './MoonflowerGladeMap';
import { worldDepthForY } from './WorldDepth';

const ROOT_NAME = 'moonflower-glade:final-presentation';

function sign(scene: Phaser.Scene, x: number, title: string, id: string) {
  const timber = gladeArt(scene, 'sign', 0, -59, 0);
  const text = scene.add
    .text(0, -89, title, {
      color: '#fff4d7',
      fontFamily: 'system-ui, sans-serif',
      fontStyle: 'bold',
      fontSize: '18px',
    })
    .setOrigin(0.5);
  scene.add
    .container(x, 832, [timber, text])
    .setDepth(worldDepthForY(832, 0.42))
    .setName(`moonflower-glade:${id}`);
}

export function ensureMoonflowerGladeFinalPresentation(scene: Phaser.Scene): void {
  if (scene.scene.key !== 'MoonflowerGladeScene' || scene.children.getByName(ROOT_NAME)) return;
  scene.add.container(0, 0).setName(ROOT_NAME).setVisible(false);
  sign(scene, 300, 'Old Garden Gate', 'old-garden-gate-sign');
  sign(scene, 2460, 'Sunbeam Village', 'sunbeam-direction-sign');
  for (const plot of MOONFLOWER_GLADE_MAP.gardenPlots) {
    gladeArt(scene, plot.id, plot.position.x, plot.position.y, 6).setName(
      `moonflower-glade:${plot.id}`,
    );
  }
}
