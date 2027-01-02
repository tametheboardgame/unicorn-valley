import { RIPPLE_IDLE_TEXTURE } from '../population/ResidentPresentation';
import Phaser from 'phaser';
import { RIPPLE_CHARACTER_ID } from '../../content/r5CrystalBrookStory';
import { LUMA_CHARACTER_ID } from '../../content/r4EggArc';
import type { SupportingResidentDefinition } from '../population/AmbientPopulationTypes';
import { R6_SUPPORTING_RESIDENTS } from '../population/R6SupportingResidentContent';
import {
  createSupportingResidentRoleSprite,
  createSupportingResidentSprite,
} from '../population/SupportingResidentArt';
import { LUMA_SPRITE_TEXTURE_KEY } from '../story/LumaSpriteAsset';
import { HORNSMITH_SPEAKER, HORNSMITH_TEXTURE } from '../world/UnicornServiceArt';
import { fitDialoguePortrait } from './DialoguePortraitArt';

function latestVisibleNamedObject<T extends Phaser.GameObjects.GameObject & { visible: boolean }>(
  scene: Phaser.Scene,
  name: string,
  matchesType: (object: Phaser.GameObjects.GameObject) => object is T,
): T | null {
  const matches: T[] = [];
  const visit = (object: Phaser.GameObjects.GameObject): void => {
    if (object.name === name && object.active && matchesType(object) && object.visible) {
      matches.push(object);
    }
    if (object instanceof Phaser.GameObjects.Container && object.visible && object.active) {
      object.list.forEach(visit);
    }
  };
  scene.children.list.forEach(visit);
  return matches.at(-1) ?? null;
}

export function createSupportingDialoguePortrait(
  scene: Phaser.Scene,
  speakerId: string,
): Phaser.GameObjects.Sprite | null {
  // The Glade can have a dormant DialogueCard alongside the active world conversation.
  const frame = latestVisibleNamedObject(
    scene,
    'dialogue-production-portrait-frame',
    (object): object is Phaser.GameObjects.Arc => object instanceof Phaser.GameObjects.Arc,
  );
  if (!frame) return null;

  let sprite: Phaser.GameObjects.Sprite;
  let kind: 'luma' | 'resident' | 'hornsmith';
  if (speakerId === LUMA_CHARACTER_ID && scene.textures.exists(LUMA_SPRITE_TEXTURE_KEY)) {
    sprite = scene.add.sprite(0, 0, LUMA_SPRITE_TEXTURE_KEY);
    sprite.setName('dialogue-production-portrait-luma');
    kind = 'luma';
  } else if (speakerId === RIPPLE_CHARACTER_ID && scene.textures.exists(RIPPLE_IDLE_TEXTURE)) {
    sprite = scene.add.sprite(0, 0, RIPPLE_IDLE_TEXTURE);
    sprite.setName('dialogue-production-portrait-ripple');
    kind = 'resident';
  } else if (speakerId === HORNSMITH_SPEAKER && scene.textures.exists(HORNSMITH_TEXTURE)) {
    sprite = scene.add.sprite(0, 0, HORNSMITH_TEXTURE);
    sprite.setName('dialogue-production-portrait-hornsmith');
    kind = 'hornsmith';
  } else if (speakerId === 'resident:rosie' && scene.textures.exists('salon-stylist')) {
    sprite = scene.add.sprite(0, 0, 'salon-stylist');
    sprite.setName('dialogue-production-portrait-resident:rosie');
    kind = 'resident';
  } else if (
    scene.scene.key === 'GrandFinalVenueScene' &&
    speakerId.startsWith('resident:') &&
    !R6_SUPPORTING_RESIDENTS.some((resident) => resident.id === speakerId)
  ) {
    // Championship guests already have canonical painted world sprites.
    // Reuse their texture for the standard dialogue portrait, rather than
    // generating a second mismatched version of the same character.
    const actor = scene.children.getByName(
      `grand-final-visitor:${speakerId.slice('resident:'.length)}`,
    );
    if (!(actor instanceof Phaser.GameObjects.Sprite)) return null;
    sprite = scene.add.sprite(0, 0, actor.texture.key, actor.frame.name);
    sprite.setName(`dialogue-production-portrait-${speakerId}`);
    kind = 'resident';
  } else {
    const residents: readonly SupportingResidentDefinition[] = R6_SUPPORTING_RESIDENTS;
    const resident = residents.find(
      (candidate) => candidate.id === speakerId || candidate.characterId === speakerId,
    );
    if (!resident) return null;

    if (resident.id === 'resident:cinnamon' || resident.id === 'resident:cardamom') {
      sprite = createSupportingResidentRoleSprite(scene, resident, 'baker');
    } else if (resident.id === 'resident:quill' || resident.id === 'resident:sage') {
      sprite = createSupportingResidentRoleSprite(scene, resident, 'monocle');
    } else {
      sprite = createSupportingResidentSprite(scene, resident);
    }
    sprite.setName(`dialogue-production-portrait-${resident.id}`);
    kind = 'resident';
  }

  const fallback = latestVisibleNamedObject(
    scene,
    'dialogue-production-portrait-fallback',
    (object): object is Phaser.GameObjects.Text => object instanceof Phaser.GameObjects.Text,
  );
  sprite.setScrollFactor(0).setDepth(130);
  fitDialoguePortrait(sprite, frame, kind);
  // A zoomed world card has the same logical frame inside a fixed UI layer.
  // Its supporting portrait must inherit that transform too.
  frame.parentContainer?.add(sprite);
  frame.parentContainer?.sort('depth');
  fallback?.setVisible(false);
  return sprite;
}
