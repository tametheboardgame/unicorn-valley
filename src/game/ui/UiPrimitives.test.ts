import type Phaser from 'phaser';
import { expect, it, vi } from 'vitest';
import { createLabelledUiAction } from './UiPrimitives';

it.each([
  [16, 28, 48, 48],
  [220, 50, 220, 50],
  [280, 48, 280, 48],
])('one labelled action covers a %i × %i control', (width, height, hitWidth, hitHeight) => {
  const label = { setOrigin: vi.fn().mockReturnThis() };
  const hit = {
    setName: vi.fn().mockReturnThis(),
    setInteractive: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
  };
  const add = { text: vi.fn(() => label), rectangle: vi.fn(() => hit) };
  const press = vi.fn();
  const action = createLabelledUiAction(
    { add } as unknown as Phaser.Scene,
    320,
    180,
    width,
    height,
    'Back to Games',
    press,
    'back',
  );
  expect(action.hit).toBe(hit);
  expect(action.label).toBe(label);
  expect(add.rectangle).toHaveBeenCalledTimes(1);
  expect(add.rectangle).toHaveBeenCalledWith(
    320,
    180,
    hitWidth,
    hitHeight,
    expect.any(Number),
    expect.any(Number),
  );
  expect(add.text).toHaveBeenCalledWith(
    320,
    180,
    'Back to Games',
    expect.objectContaining({ fontSize: '14px' }),
  );
  expect(label.setOrigin).toHaveBeenCalledWith(0.5);
  expect(hit.setName).toHaveBeenCalledWith('back');
  expect(hit.setInteractive).toHaveBeenCalledTimes(1);
  expect(hit.on).toHaveBeenCalledTimes(1);
  expect(hit.on).toHaveBeenCalledWith('pointerdown', press);
  expect(press).not.toHaveBeenCalled();
});
