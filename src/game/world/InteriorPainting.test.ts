import type Phaser from 'phaser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AtmosphericTimeState } from '../atmosphere/AtmosphericTimeService';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  remove: vi.fn(),
  getState: vi.fn(),
  subscribe: vi.fn(),
}));
vi.mock('phaser', () => ({
  default: {
    CANVAS: 1,
    Display: { Canvas: { CanvasPool: { create: mocks.create, remove: mocks.remove } } },
  },
}));
vi.mock('../atmosphere/AtmosphericTimeService', () => ({
  getBrowserAtmosphericTimeService: () => ({
    getState: mocks.getState,
    subscribe: mocks.subscribe,
  }),
}));

import { interiorPainting } from './InteriorPainting';

class FakeSceneEvents {
  private readonly listeners = new Map<string, Set<() => void>>();

  public once(event: string, listener: () => void): void {
    const listeners = this.listeners.get(event) ?? new Set();
    listeners.add(listener);
    this.listeners.set(event, listeners);
  }

  public off(event: string, listener: () => void): void {
    this.listeners.get(event)?.delete(listener);
  }

  public emit(event: string): void {
    const listeners = this.listeners.get(event);
    this.listeners.delete(event);
    for (const listener of listeners ?? []) listener();
  }
}

function harness() {
  const context = { save: vi.fn(), restore: vi.fn(), lineCap: '', lineJoin: '' };
  const canvas = { getContext: vi.fn(() => context) };
  mocks.create.mockReturnValue(canvas);
  const texture = { refresh: vi.fn(), getContext: vi.fn(() => context) };
  const textures = { exists: vi.fn(() => false), addCanvas: vi.fn(() => texture), remove: vi.fn() };
  const image = { setName: vi.fn().mockReturnThis(), setDepth: vi.fn().mockReturnThis() };
  const add = { image: vi.fn(() => image) };
  const events = new FakeSceneEvents();
  const scene = { textures, add, events } as unknown as Phaser.Scene;
  return { canvas, context, texture, textures, image, add, events, scene };
}

describe('InteriorPainting one-upload initial artwork', () => {
  beforeEach(() => vi.resetAllMocks());

  it('paints before registering the canvas texture; no initial refresh or persistent ownership', () => {
    const h = harness();
    const draw = vi.fn();
    h.textures.addCanvas.mockImplementation(() => {
      expect(draw).toHaveBeenCalledTimes(1);
      return h.texture;
    });
    expect(interiorPainting(h.scene, 'room')('chair', 10, 12, 250, 180, 4, draw)).toBe(h.image);
    expect(draw).toHaveBeenCalledWith(expect.anything(), 'morning');
    expect(h.textures.addCanvas).toHaveBeenCalledWith('room:chair', h.canvas);
    expect(h.texture.refresh).not.toHaveBeenCalled();
    expect(h.add.image).toHaveBeenCalledWith(10, 12, 'room:chair');
    expect(mocks.subscribe).not.toHaveBeenCalled();
    h.events.emit('shutdown');
    h.events.emit('destroy');
    expect(h.textures.remove).toHaveBeenCalledExactlyOnceWith('room:chair');
  });

  it('uses real clock for initial artwork and refreshes only on later time changes', () => {
    const h = harness();
    const draw = vi.fn();
    let subscriber: ((time: AtmosphericTimeState) => void) | null = null;
    const unsubscribe = vi.fn();
    mocks.getState.mockReturnValue('night');
    mocks.subscribe.mockImplementation((listener: (time: AtmosphericTimeState) => void) => {
      subscriber = listener;
      return unsubscribe;
    });
    interiorPainting(h.scene, 'room')('window', 10, 12, 250, 180, 4, draw, true);
    expect(draw).toHaveBeenCalledWith(expect.anything(), 'night');
    expect(h.texture.refresh).not.toHaveBeenCalled();
    expect(subscriber).not.toBeNull();
    const clockChange = mocks.subscribe.mock.calls[0]?.[0] as (time: AtmosphericTimeState) => void;
    clockChange('sunset');
    expect(draw).toHaveBeenLastCalledWith(expect.anything(), 'sunset');
    expect(h.texture.refresh).toHaveBeenCalledTimes(1);
    h.events.emit('shutdown');
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(h.textures.remove).toHaveBeenCalledExactlyOnceWith('room:window');
  });

  it('returns the pooled canvas if painting fails before texture registration', () => {
    const h = harness();
    expect(() =>
      interiorPainting(h.scene, 'room')('broken', 10, 12, 250, 180, 4, () => {
        throw new Error('paint failed');
      }),
    ).toThrow('paint failed');
    expect(h.context.restore).toHaveBeenCalledTimes(1);
    expect(h.textures.addCanvas).not.toHaveBeenCalled();
    expect(mocks.remove).toHaveBeenCalledExactlyOnceWith(h.canvas);
  });
});
