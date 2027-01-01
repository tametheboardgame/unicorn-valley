import type Phaser from 'phaser';
import { furnishSalon } from './SalonArt';
import { paintWorkshop } from './HornsmithWorkshop';
import { interiorPainting } from './InteriorPainting';
import { drawHornsmith } from './UnicornServiceArt';

export { SALON_HOST } from './SalonArt';
export const WORKSHOP_HOST = { x: 565, y: 482 };

export function furnishServiceRoom(scene: Phaser.Scene, salon: boolean): void {
  if (!salon) {
    interiorPainting(scene, 'forge-art')('workshop', 640, 360, 1280, 720, 0, (p) =>
      paintWorkshop(scene, p),
    ).setName('service-interior');
    drawHornsmith(scene, WORKSHOP_HOST.x, WORKSHOP_HOST.y, 0.46);
    return;
  }
  furnishSalon(scene);
}
