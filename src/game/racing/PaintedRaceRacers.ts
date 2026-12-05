import type Phaser from 'phaser';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { R6_SUPPORTING_RESIDENTS } from '../population/R6SupportingResidentContent';
import { NOVA_APPEARANCE, NOVA_PALETTE } from '../visual/NovaPresentation';
import { NOVA_RACER_ID } from './RaceCompetition';

export function paintedRacerKey(id: string): string {
  return `painted-${id}`;
}

export function ensurePaintedRacerFrames(scene: Phaser.Scene, id: string): string {
  const key = paintedRacerKey(id);
  if (!scene.textures.exists(key)) {
    const residentId = id.replace('racer:', 'resident:');
    const appearance =
      id === NOVA_RACER_ID
        ? NOVA_APPEARANCE
        : R6_SUPPORTING_RESIDENTS.find((resident) => resident.id === residentId)?.appearance;
    if (!appearance) throw new Error(`Missing appearance for ${id}`);
    const painter = getPaintedUnicornArt(scene);
    if (painter) {
      painter.createPaintedUnicornFrames(
        scene,
        key,
        appearance,
        id === NOVA_RACER_ID ? NOVA_PALETTE : undefined,
      );
    } else {
      createUnicornAppearanceTexture(scene, key, appearance);
    }
  }
  return key;
}
