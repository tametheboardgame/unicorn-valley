import { describe, expect, it } from 'vitest';
import { CRYSTAL_GROTTO_MAP, GROTTO_WORKSHOP } from '../world/MicroLocationTraversalMaps';
import { isDoorAtContact, reachesDoorContact, resolveDoorContact } from './DoorContact';
import type { InteractionTarget } from './InteractionTarget';

const up = { x: 0, y: -200 };
const door: InteractionTarget = {
  id: 'hornsmith',
  label: 'The Hornsmith',
  actionLabel: 'Enter',
  actionKind: 'enter',
  activationMode: 'walk-through',
  doorDirection: 'up',
  interactionRadius: 34,
  position: { x: 155, y: 335 },
  doorContact: GROTTO_WORKSHOP.doorContact,
  directArea: { width: 174, height: 176, offsetY: -141 },
  result: { type: 'message', title: '', message: '' },
};
const contact = resolveDoorContact(door, { x: 155, y: 335 });

describe('oriented door contact', () => {
  it('opens at the real blocked Hornsmith face across its opening, not an offset circle', () => {
    for (const x of [100, 155, 205]) {
      const point = { x, y: 287 };
      expect(reachesDoorContact(contact, point, point, up, CRYSTAL_GROTTO_MAP)).toBe(true);
      expect(reachesDoorContact(contact, point, point, { x: 200, y: 0 }, CRYSTAL_GROTTO_MAP)).toBe(
        false,
      );
      expect(reachesDoorContact(contact, point, point, { x: 0, y: 200 }, CRYSTAL_GROTTO_MAP)).toBe(
        false,
      );
      expect(reachesDoorContact(contact, point, point, { x: 0, y: 0 }, CRYSTAL_GROTTO_MAP)).toBe(
        false,
      );
    }
    expect(reachesDoorContact(contact, { x: 270, y: 287 }, null, up, CRYSTAL_GROTTO_MAP)).toBe(
      false,
    );
    expect(reachesDoorContact(contact, { x: 155, y: 335 }, null, up, CRYSTAL_GROTTO_MAP)).toBe(
      false,
    );
  });

  it('lets a fresh inward press enter from a stationary occupied face without backing out', () => {
    const point = { x: 155, y: 287 };
    expect(reachesDoorContact(contact, point, point, null, CRYSTAL_GROTTO_MAP)).toBe(false);
    expect(reachesDoorContact(contact, point, point, up, CRYSTAL_GROTTO_MAP)).toBe(true);
    expect(isDoorAtContact(contact, { x: 155, y: 315 }, CRYSTAL_GROTTO_MAP)).toBe(false);
  });

  it('clamps an authored face behind a real collider to the accessible body contact', () => {
    const shifted = { ...contact, position: { x: 155, y: 260 } };
    expect(reachesDoorContact(shifted, { x: 155, y: 287 }, null, up, CRYSTAL_GROTTO_MAP)).toBe(
      true,
    );
    expect(reachesDoorContact(shifted, { x: 155, y: 310 }, null, up, CRYSTAL_GROTTO_MAP)).toBe(
      false,
    );
  });

  it('uses a bounded swept crossing for a fast real movement, not a remote teleport', () => {
    const opening = { ...contact, position: { x: 155, y: 300 } };
    expect(reachesDoorContact(opening, { x: 155, y: 260 }, { x: 155, y: 320 }, up)).toBe(true);
    expect(reachesDoorContact(opening, { x: 155, y: 260 }, { x: 155, y: 700 }, up)).toBe(false);
    expect(reachesDoorContact(opening, { x: 250, y: 260 }, { x: 250, y: 320 }, up)).toBe(false);
  });

  it('preserves each of the four cardinal normal directions', () => {
    const point = { x: 700, y: 500 };
    for (const [direction, movement] of [
      ['up', { x: 0, y: -200 }],
      ['down', { x: 0, y: 200 }],
      ['left', { x: -200, y: 0 }],
      ['right', { x: 200, y: 0 }],
    ] as const) {
      const oriented = { ...contact, position: point, direction };
      expect(reachesDoorContact(oriented, point, point, movement)).toBe(true);
      expect(reachesDoorContact(oriented, point, point, { x: -movement.x, y: -movement.y })).toBe(
        false,
      );
    }
  });
});
