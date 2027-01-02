import type Phaser from 'phaser';
import { expect, it, vi } from 'vitest';
import { SceneryCopy } from './WorldScenery';

vi.mock('./InteriorPainting', () => ({}));
vi.mock('phaser', () => ({
  default: {
    GameObjects: {
      Image: class {
        visible = true;
        x = 40;
        y = 0;
        originX = 0.5;
        originY = 0.5;
        displayWidth = 20;
        displayHeight = 20;
        rotation = 0;
        scrollFactorX = 1;
        scrollFactorY = 1;
        willRender() {
          return this.visible;
        }
        getBounds = vi.fn((out: { x: number }) => {
          out.x = this.x;
          return out;
        });
      },
      Container: class {},
      Graphics: class {},
    },
    Geom: {
      Rectangle: class {},
      Intersects: {
        RectangleToRectangle: (area: { x: number }, view: { right: number }) =>
          area.x <= view.right,
      },
    },
  },
}));

it('reuses stationary bounds across cameras but always tests the current view', () => {
  const sprite = new SceneryCopy({} as Phaser.Scene, 40, 0, 'paint');
  const camera = {
    worldView: { right: 80 },
    rotation: 0,
  } as unknown as Phaser.Cameras.Scene2D.Camera & { rotation: number };
  expect(sprite.willRender(camera)).toBe(true);
  camera.worldView.right = 30;
  expect(sprite.willRender(camera)).toBe(false);
  expect(sprite.getBounds).toHaveBeenCalledTimes(1);
  sprite.x = 15;
  expect(sprite.willRender(camera)).toBe(true);
  for (const key of [
    'y',
    'displayWidth',
    'displayHeight',
    'originX',
    'originY',
    'rotation',
  ] as const) {
    sprite[key] += 0.25;
    sprite.willRender(camera);
    sprite.willRender(camera);
  }
  expect(sprite.getBounds).toHaveBeenCalledTimes(8);
  camera.worldView.right = 0;
  camera.rotation = 0.5;
  expect(sprite.willRender(camera)).toBe(true);
  sprite.visible = false;
  expect(sprite.willRender(camera)).toBe(false);
});
