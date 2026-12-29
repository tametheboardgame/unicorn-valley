import type Phaser from 'phaser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPaintedCanvasTexture } from './PaintedCanvasTexture';

const mocks = vi.hoisted(() => ({ create: vi.fn(), remove: vi.fn() }));
vi.mock('phaser', () => ({
  default: { CANVAS: 1, Display: { Canvas: { CanvasPool: mocks } } },
}));

function sceneHarness() {
  const context = { fillRect: vi.fn() };
  const canvas = { getContext: vi.fn(() => context) };
  const texture = { refresh: vi.fn() };
  const textures = { exists: vi.fn(() => false), addCanvas: vi.fn(() => texture) };
  const scene = { textures } as unknown as Phaser.Scene;
  mocks.create.mockReturnValue(canvas);
  return { context, canvas, texture, textures, scene };
}

describe('paint-before-register CanvasTexture', () => {
  beforeEach(() => vi.resetAllMocks());

  it('paints before the single registration and retains the painter result', () => {
    const h = sceneHarness();
    const paint = vi.fn(() => 23);
    h.textures.addCanvas.mockImplementation(() => {
      expect(paint).toHaveBeenCalledExactlyOnceWith(h.context);
      return h.texture;
    });
    expect(createPaintedCanvasTexture(h.scene, 'sprite', 244, 202, paint)).toEqual({
      texture: h.texture,
      painted: 23,
    });
    expect(mocks.create).toHaveBeenCalledWith(h.textures, 244, 202, 1, true);
    expect(h.textures.addCanvas).toHaveBeenCalledExactlyOnceWith('sprite', h.canvas);
    expect(h.canvas.getContext).toHaveBeenCalledWith('2d', { willReadFrequently: true });
    expect(h.texture.refresh).not.toHaveBeenCalled();
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it('does not allocate, paint or overwrite an existing texture', () => {
    const h = sceneHarness();
    h.textures.exists.mockReturnValue(true);
    const paint = vi.fn();
    expect(createPaintedCanvasTexture(h.scene, 'sprite', 244, 202, paint)).toBeNull();
    expect(mocks.create).not.toHaveBeenCalled();
    expect(paint).not.toHaveBeenCalled();
    expect(h.textures.addCanvas).not.toHaveBeenCalled();
  });

  it('returns canvas to the pool if the painter throws', () => {
    const h = sceneHarness();
    expect(() =>
      createPaintedCanvasTexture(h.scene, 'sprite', 244, 202, () => {
        throw new Error('paint error');
      }),
    ).toThrow('paint error');
    expect(mocks.remove).toHaveBeenCalledExactlyOnceWith(h.canvas);
    expect(h.textures.addCanvas).not.toHaveBeenCalled();
  });

  it('returns the allocated canvas if registration fails', () => {
    const h = sceneHarness();
    h.textures.addCanvas.mockReturnValue(null as never);
    expect(createPaintedCanvasTexture(h.scene, 'sprite', 244, 202, vi.fn())).toBeNull();
    expect(mocks.remove).toHaveBeenCalledExactlyOnceWith(h.canvas);
  });

  it('releases the canvas if the browser cannot provide a 2D context', () => {
    const h = sceneHarness();
    h.canvas.getContext.mockReturnValue(null as never);
    expect(createPaintedCanvasTexture(h.scene, 'sprite', 244, 202, vi.fn())).toBeNull();
    expect(mocks.remove).toHaveBeenCalledExactlyOnceWith(h.canvas);
    expect(h.textures.addCanvas).not.toHaveBeenCalled();
  });
});
