import type Phaser from 'phaser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateGraphicsTextureOnce } from './PaintedGraphicsTexture';

function harness() {
  const canvas = { width: 0, height: 0 };
  const createElement = vi.fn(() => canvas);
  vi.stubGlobal('document', { createElement });
  const textures = { exists: vi.fn(() => false), addCanvas: vi.fn(() => ({})) };
  const graphics = { scene: { textures }, generateTexture: vi.fn() };
  graphics.generateTexture.mockReturnValue(graphics);
  return {
    canvas,
    createElement,
    textures,
    graphics: graphics as unknown as Phaser.GameObjects.Graphics,
    draw: graphics.generateTexture,
  };
}

describe('Graphics initial rasterisation', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('paints the correctly sized external canvas before the single registration', () => {
    const h = harness();
    h.textures.addCanvas.mockImplementation(() => {
      expect(h.draw).toHaveBeenCalledExactlyOnceWith(h.canvas, 1024, 768);
      expect(h.canvas).toEqual({ width: 1024, height: 768 });
      return {};
    });
    expect(generateGraphicsTextureOnce(h.graphics, 'arcade-ground', 1024, 768)).toBe(h.graphics);
    expect(h.createElement).toHaveBeenCalledExactlyOnceWith('canvas');
    expect(h.textures.addCanvas).toHaveBeenCalledExactlyOnceWith('arcade-ground', h.canvas);
  });

  it('retains the existing-key string overload for a repaint', () => {
    const h = harness();
    h.textures.exists.mockReturnValue(true);
    expect(generateGraphicsTextureOnce(h.graphics, 'field', 1024, 768)).toBe(h.graphics);
    expect(h.draw).toHaveBeenCalledExactlyOnceWith('field', 1024, 768);
    expect(h.createElement).not.toHaveBeenCalled();
    expect(h.textures.addCanvas).not.toHaveBeenCalled();
  });

  it('releases the temporary canvas if drawing throws', () => {
    const h = harness();
    h.draw.mockImplementation(() => {
      throw new Error('paint failed');
    });
    expect(() => generateGraphicsTextureOnce(h.graphics, 'field', 1024, 768)).toThrow(
      'paint failed',
    );
    expect(h.canvas).toEqual({ width: 1, height: 1 });
    expect(h.textures.addCanvas).not.toHaveBeenCalled();
  });

  it('releases the temporary canvas if registration fails', () => {
    const h = harness();
    h.textures.addCanvas.mockReturnValue(null as never);
    expect(() => generateGraphicsTextureOnce(h.graphics, 'field', 1024, 768)).toThrow(
      'Could not create graphics texture field',
    );
    expect(h.canvas).toEqual({ width: 1, height: 1 });
  });
});
