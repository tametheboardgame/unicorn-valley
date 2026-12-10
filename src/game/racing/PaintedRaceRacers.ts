import type Phaser from 'phaser';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import {
  getUnicornProductionTextureKey,
  type UnicornProductionPose,
} from '../player/UnicornProductionArt';
import { R6_SUPPORTING_RESIDENTS } from '../population/R6SupportingResidentContent';
import { NOVA_APPEARANCE, NOVA_PALETTE } from '../visual/NovaPresentation';
import { NOVA_RACER_ID } from './RaceCompetition';
import type { RaceRunState } from './RaceRun';

export function applyPaintedRacePlayerPose(
  sprite: Phaser.GameObjects.Sprite,
  baseTexture: string,
  runState: RaceRunState,
  raceStarted: boolean,
  elapsedMs: number,
): boolean {
  if (!getPaintedUnicornArt(sprite.scene)?.isPaintedUnicornTexture(sprite.texture)) {
    return false;
  }

  const { movement, stumbleRemaining, forwardControlMultiplier } = runState;
  let pose: UnicornProductionPose = 'idle';
  if (!movement.grounded) {
    pose = 'celebrate'; // This production frame uses the painted jump artwork.
  } else if (
    raceStarted &&
    !movement.finished &&
    stumbleRemaining <= 0 &&
    forwardControlMultiplier > 0
  ) {
    pose = Math.floor(elapsedMs / 104) % 2 === 0 ? 'gallop-a' : 'gallop-b';
  }

  const texture = getUnicornProductionTextureKey(baseTexture, pose);
  if (sprite.texture.key !== texture) sprite.setTexture(texture);
  sprite.setAngle(
    movement.grounded ? 0 : Math.min(8, Math.max(-8, movement.verticalVelocity * 0.014)),
  );
  return true;
}

export function paintedRacerKey(id: string): string {
  return `painted-${id}`;
}

export function getPaintedRacerAppearance(id: string) {
  const residentId = id.replace('racer:', 'resident:');
  const appearance =
    id === NOVA_RACER_ID
      ? NOVA_APPEARANCE
      : R6_SUPPORTING_RESIDENTS.find((resident) => resident.id === residentId)?.appearance;
  if (!appearance) throw new Error(`Missing appearance for ${id}`);
  return { appearance, palette: id === NOVA_RACER_ID ? NOVA_PALETTE : undefined };
}

export function ensurePaintedRacerFrames(scene: Phaser.Scene, id: string): string {
  const key = paintedRacerKey(id);
  if (!scene.textures.exists(key)) {
    const { appearance, palette } = getPaintedRacerAppearance(id);
    const painter = getPaintedUnicornArt(scene);
    if (painter) {
      painter.createPaintedUnicornFrames(scene, key, appearance, palette);
    } else {
      createUnicornAppearanceTexture(scene, key, appearance);
    }
  }
  return key;
}
