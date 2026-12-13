import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';
import {
  addCoreNpcIdleTween,
  CORE_NPC_IDS,
  CORE_NPC_UNICORN_LEG_COUNT,
  CORE_NPC_VISUALS,
  CORE_NPC_WORLD_ORIGIN_Y,
  getCoreNpcTextureKey,
  PIP_SPECIES_NAME,
} from './CoreNpcProductionArt';

describe('CoreNpcProductionArt', () => {
  it('defines six stable and visually distinct core identities', () => {
    expect(CORE_NPC_IDS).toEqual(['nova', 'willow', 'pip', 'pebble', 'lumi', 'marigold']);
    expect(new Set(CORE_NPC_IDS.map((id) => CORE_NPC_VISUALS[id].silhouette)).size).toBe(6);
    expect(new Set(CORE_NPC_IDS.map((id) => CORE_NPC_VISUALS[id].motif)).size).toBe(6);
    expect(new Set(CORE_NPC_IDS.map((id) => CORE_NPC_VISUALS[id].body)).size).toBe(6);
  });

  it('keeps world unicorn NPCs four-legged and hoof-grounded', () => {
    expect(CORE_NPC_UNICORN_LEG_COUNT).toBe(4);
    expect(CORE_NPC_WORLD_ORIGIN_Y).toBeGreaterThan(0.87);
    expect(CORE_NPC_WORLD_ORIGIN_Y).toBeLessThan(0.89);
  });

  it('defines Pip as a glimmerling rather than a unicorn silhouette', () => {
    expect(PIP_SPECIES_NAME).toBe('Glimmerling');
    expect(CORE_NPC_VISUALS.pip.silhouette).toBe('glimmerling');
    expect(CORE_NPC_VISUALS.pip.silhouette).not.toBe(CORE_NPC_VISUALS.nova.silhouette);
  });

  it('keeps neutral and happy expression textures stable and collision-free', () => {
    const keys = CORE_NPC_IDS.flatMap((id) => [
      getCoreNpcTextureKey(id, 'neutral'),
      getCoreNpcTextureKey(id, 'happy'),
    ]);
    expect(new Set(keys).size).toBe(CORE_NPC_IDS.length * 2);
    expect(getCoreNpcTextureKey('nova', 'neutral')).toBe('core-npc-production:nova:neutral');
    expect(getCoreNpcTextureKey('pip', 'happy')).toBe('core-npc-production:pip:happy');
  });

  it.each([
    { reducedMotion: true, timeScale: 0 },
    { reducedMotion: false, timeScale: 1 },
  ])('starts idle tweens at time scale $timeScale', ({ reducedMotion, timeScale }) => {
    const settings = vi.spyOn(getBrowserAccessibilitySettingsStore(), 'load').mockReturnValue({
      reducedMotion,
      highVisibilityInteractions: false,
    });
    const tween = {
      timeScale: 1,
      setTimeScale(value: number) {
        this.timeScale = value;
        return this;
      },
    };
    const scene = { tweens: { add: () => tween } } as unknown as Phaser.Scene;
    const sprite = { y: 833 } as Phaser.GameObjects.Sprite;

    try {
      expect(addCoreNpcIdleTween(scene, sprite, 'pip')).toBe(tween);
      expect(tween.timeScale).toBe(timeScale);
    } finally {
      settings.mockRestore();
    }
  });
});
