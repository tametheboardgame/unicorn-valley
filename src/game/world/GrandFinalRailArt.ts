import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import {
  BODY_COLOURS,
  colourValue,
  HAIR_COLOURS,
  type UnicornAppearance,
} from '../player/UnicornAppearance';
import { R6_SUPPORTING_RESIDENTS } from '../population/R6SupportingResidentContent';
import { NOVA_APPEARANCE } from '../visual/NovaPresentation';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { ensurePaintedRacerFrames } from '../racing/PaintedRaceRacers';
import { RAINBOW_RUN_NPC_RACERS } from '../racing/RaceCompetition';
import { LUMA_SPRITE_TEXTURE_KEY } from '../story/LumaSpriteAsset';
import { createCharacterNameTag } from '../ui/CharacterNameTag';
import { createUiText } from '../ui/UiPrimitives';
import type { MapPoint } from './MapTraversal';
import { worldDepthForY } from './WorldDepth';

const TEAL = 0x356c70;
const CREAM = 0xf9e4b9;
const GOLD = 0xe8b766;

export function createGrandFinalTrain(
  scene: Phaser.Scene,
  x: number,
  y: number,
  animate = false,
): Phaser.GameObjects.Container {
  const art = scene.add.graphics();
  art.fillStyle(0x28464a, 0.2).fillEllipse(0, 0, 800, 30);
  for (const offset of [-388, -132]) {
    art.fillStyle(0x33434b).fillRoundedRect(offset, -108, 245, 109, 16);
    art.fillStyle(TEAL).fillRoundedRect(offset + 4, -102, 237, 91, 12);
    art.fillStyle(CREAM).fillRoundedRect(offset + 8, -86, 229, 44, 9);
    art.fillStyle(GOLD).fillRect(offset + 8, -36, 229, 6);
    for (const windowX of [22, 77, 132, 187]) {
      art.fillStyle(0x456b77).fillRoundedRect(offset + windowX, -82, 44, 35, 7);
      art.fillStyle(0xaddce1).fillRoundedRect(offset + windowX + 3, -79, 38, 29, 5);
      art.lineStyle(2, 0xdaf2ea).lineBetween(offset + windowX + 7, -73, offset + windowX + 21, -59);
    }
    for (const wheelX of [offset + 35, offset + 210]) {
      art.fillStyle(0x30464d).fillCircle(wheelX, -3, 16);
      art.fillStyle(GOLD).fillCircle(wheelX, -3, 7);
    }
  }
  // Round-front coastal steam locomotive and its brass fittings.
  art.fillStyle(0x32454e).fillRoundedRect(125, -113, 262, 114, 16);
  art.fillStyle(TEAL).fillRoundedRect(130, -107, 250, 96, 14);
  art.fillStyle(CREAM).fillRoundedRect(139, -100, 92, 61, 8);
  art.fillStyle(0x9dd3d7).fillRoundedRect(145, -94, 80, 48, 7);
  art.fillStyle(0x31535b).fillRoundedRect(227, -81, 153, 67, 25);
  art.fillStyle(GOLD).fillRoundedRect(310, -114, 25, 48, 5);
  art.fillStyle(0x334850).fillRoundedRect(305, -119, 35, 12, 4);
  art.fillStyle(GOLD).fillCircle(374, -59, 12);
  art.fillStyle(0xfff4c4).fillCircle(376, -60, 7);
  art.fillStyle(CREAM).fillRect(135, -31, 240, 7);
  for (const wheelX of [160, 245, 333]) {
    art.fillStyle(0x30464d).fillCircle(wheelX, -4, 19);
    art.fillStyle(GOLD).fillCircle(wheelX, -4, 9);
  }
  art.lineStyle(5, GOLD).lineBetween(160, -4, 333, -4);
  const name = createUiText(scene, 6, -19, 'UNICORN LAND RAIL', {
    fontSize: '11px',
    color: '#fff0c6',
    fontStyle: 'bold',
  }).setOrigin(0.5);
  const headboard = createUiText(scene, 285, -47, 'EXPRESS', {
    fontSize: '13px',
    color: '#fff0c6',
    fontStyle: 'bold',
  }).setOrigin(0.5);
  const train = scene.add
    .container(x, y, [art, name, headboard])
    .setName('grand-final-express-train')
    .setDepth(5);
  if (animate && !isReducedMotionEnabled()) {
    train.x = x - 1200;
    scene.tweens.add({ targets: train, x, duration: 1800, ease: 'Sine.Out' });
  }
  return train;
}

const RACER_LINES = [
  'We are all going to the Grand Final! See you at the starting gate.',
  'Galloping, surfing and driving in one race. I cannot wait!',
  'Ready for the biggest race in the Valley? Good luck!',
] as const;

export function createGrandFinalRacerTargets(
  scene: Phaser.Scene,
  positions: readonly MapPoint[],
  area: 'station' | 'venue',
): InteractionTarget[] {
  return RAINBOW_RUN_NPC_RACERS.map((racer, index) => {
    const position = positions[index];
    const depth = worldDepthForY(position.y, 0.2);
    scene.add
      .sprite(position.x, position.y, ensurePaintedRacerFrames(scene, racer.id))
      .setDisplaySize(132, 108)
      .setOrigin(0.5, 0.82)
      .setDepth(depth)
      .setName(`grand-final-${area}-racer:${racer.id}`);
    createCharacterNameTag(scene, position.x, position.y - 94, racer.name, racer.tint, depth + 0.1);
    return {
      id: `interaction:grand-final-${area}-racer:${racer.id}`,
      label: racer.name,
      actionLabel: 'Talk',
      actionKind: 'talk',
      position,
      interactionRadius: 92,
      priority: 15,
      result: {
        type: 'callback',
        activate: () =>
          getWorldConversationPresenter().startShort(
            scene,
            index === 0 ? 'character:nova' : racer.id.replace('racer:', 'resident:'),
            racer.name,
            RACER_LINES[index],
          ),
      },
    };
  });
}

/** Use the same painted over-the-shoulder layers as the rider trails. */
export function createGrandFinalCarriagePassengers(
  scene: Phaser.Scene,
  playerName: string,
  appearance: UnicornAppearance,
  lumaIsTravelling: boolean,
): void {
  const passengers = [
    { name: playerName, appearance },
    ...RAINBOW_RUN_NPC_RACERS.map((racer) => ({
      name: racer.name,
      appearance:
        racer.id === 'racer:nova'
          ? NOVA_APPEARANCE
          : (R6_SUPPORTING_RESIDENTS.find(
              (resident) => resident.id === racer.id.replace('racer:', 'resident:'),
            )?.appearance ?? appearance),
    })),
  ];
  const painter = getPaintedUnicornArt(scene);
  // Opaque foreground behind the seat backs occludes every passenger layer.
  const foreground = scene.add.graphics().setDepth(3.2).setName('grand-final-seat-foreground');
  foreground.fillStyle(0x31555a).fillRect(0, 514, 1280, 206);
  foreground.fillStyle(0x203d48).fillRect(0, 578, 1280, 142);
  foreground.fillStyle(0xd9ba87).fillRect(0, 576, 1280, 3);
  passengers.forEach((passenger, index) => {
    const x = [220, 500, 780, 1060][index];
    const y = 270 + (index % 2) * 10;
    if (painter) {
      const key = `grand-final-passenger:${index}`;
      painter.paintUnicornTexture(scene, key, passenger.appearance, 'rear', 1.5);
      painter.paintUnicornTexture(scene, `${key}:mane`, passenger.appearance, 'rear-mane', 1.5);
      // Clip rear artwork at the top of the upholstery as well.
      const cropHeight = 515 - y;
      const body = scene.add.image(x, y, key).setOrigin(0.5, 0).setDepth(3).setName(key);
      body.setCrop(0, 0, body.width, cropHeight);
      const mane = scene.add.image(x, y, `${key}:mane`).setOrigin(0.5, 0).setDepth(3.1);
      mane.setCrop(0, 0, mane.width, cropHeight);
    } else {
      const g = scene.add.graphics({ x, y }).setDepth(3);
      const coat = colourValue(BODY_COLOURS, passenger.appearance.bodyColour);
      const mane = colourValue(HAIR_COLOURS, passenger.appearance.maneColour);
      g.fillStyle(coat).fillEllipse(0, 195, 176, 190);
      g.fillTriangle(-74, 111, -68, 34, -18, 105);
      g.fillTriangle(74, 111, 68, 34, 18, 105);
      g.fillStyle(0xe9bf77).fillTriangle(-13, 79, 0, 12, 13, 79);
      g.fillStyle(coat).fillEllipse(0, 119, 134, 145);
      g.fillStyle(mane).fillEllipse(0, 141, 90, 132).fillEllipse(21, 211, 87, 170);
    }
    // The foreground seat back occludes the shoulders, not the heads or scenery.
    const seat = scene.add.graphics({ x, y: 520 }).setDepth(3.5);
    seat.fillStyle(0x203d48).fillRoundedRect(-121, -5, 242, 66, 17);
    seat.fillStyle(0x926e86).fillRoundedRect(-116, -11, 232, 59, 15);
    seat.fillStyle(0xb08ba2).fillRoundedRect(-109, -7, 218, 43, 12);
    seat.lineStyle(2, 0xe1bcca, 0.8).strokeRoundedRect(-105, -3, 210, 39, 10);
    seat.fillStyle(0xd5b685).fillRoundedRect(-124, -11, 248, 10, 4);
    createUiText(scene, x, 565, passenger.name, {
      color: '#fff0cf',
      fontSize: '18px',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setDepth(4);
  });

  if (lumaIsTravelling && scene.textures.exists(LUMA_SPRITE_TEXTURE_KEY)) {
    scene.add.ellipse(309, 474, 97, 31, 0x68495f).setDepth(3.05);
    scene.add.ellipse(309, 470, 92, 26, 0xc995b9).setDepth(3.06);
    scene.add
      .image(309, 441, LUMA_SPRITE_TEXTURE_KEY)
      .setDisplaySize(78, 78)
      .setFlipX(true)
      .setDepth(3.12)
      .setName('grand-final-train-luma');
  }
}

/** Layered scenic views through the carriage windows. */
export function drawGrandFinalWindow(
  graphics: Phaser.GameObjects.Graphics,
  region: number,
  scroll: number,
): void {
  const palettes = [
    { sky: 0x9bd7e6, hill: 0xe9cc99, ground: 0x74bdcb, tree: 0xd5a96e },
    { sky: 0xb9d6cb, hill: 0x8eb69b, ground: 0x5b876c, tree: 0x436b60 },
    { sky: 0xc9d0ef, hill: 0x8b9cc9, ground: 0x7db3be, tree: 0xa58ad3 },
    { sky: 0xb9e4ef, hill: 0xa3d7a6, ground: 0x81b980, tree: 0xe8a9c9 },
  ];
  const p = palettes[region];
  const wrap = (x: number, width: number) => ((x % width) + width) % width;
  graphics.clear().fillStyle(p.sky).fillRect(90, 110, 1100, 410);
  graphics.fillStyle(0xffefba, 0.9).fillCircle(1050, 164, 37);
  for (let i = 0; i < 6; i++) {
    const x = 50 + wrap(i * 246 - scroll * 0.18, 1476);
    graphics.fillStyle(0xffffff, 0.7).fillEllipse(x, 160 + (i % 3) * 18, 138, 24);
    graphics.fillEllipse(x - 24, 148 + (i % 3) * 18, 66, 29);
  }
  for (let i = 0; i < 8; i++) {
    const x = -30 + wrap(i * 190 - scroll * 0.35, 1520);
    graphics.fillStyle(p.hill).fillEllipse(x, 305, 390, 165);
    graphics.fillStyle(p.hill, 0.65).fillEllipse(x + 95, 344, 300, 120);
  }
  graphics.fillStyle(p.ground).fillRect(90, 325, 1100, 195);
  for (let i = 0; i < 12; i++) {
    const x = -40 + wrap(i * 122 - scroll * 0.85, 1464);
    if (region === 0) {
      graphics.fillStyle(0xf1d49b).fillEllipse(x, 380 + (i % 3) * 21, 175, 42);
      graphics.lineStyle(3, 0xf2ffff, 0.9);
      graphics.lineBetween(x - 40, 353 + (i % 3) * 13, x + 38, 353 + (i % 3) * 13);
      graphics.fillStyle(0xfdf2d1).fillCircle(x + 20, 409, 6);
    } else if (region === 2) {
      const h = 45 + (i % 4) * 18;
      graphics.fillStyle(0x629aaa).fillEllipse(x, 428, 79, 20);
      graphics.fillStyle(p.tree).fillTriangle(x - 30, 425, x + 4, 425 - h, x + 32, 425);
      graphics.fillStyle(0xe6e4ff).fillTriangle(x + 4, 425 - h, x + 10, 421, x + 32, 425);
      graphics.fillStyle(0x735ca1).fillTriangle(x + 10, 421, x - 30, 425, x + 4, 425 - h);
      graphics.fillStyle(0xc1f7f3).fillCircle(x + 42, 441, 4);
    } else {
      graphics.fillStyle(0x88735c).fillRoundedRect(x - 7, 300, 14, 110, 6);
      const foliage = region === 1 ? 0x477960 : p.tree;
      graphics.fillStyle(foliage).fillEllipse(x, 301, 83, 104);
      graphics.fillStyle(region === 1 ? 0x6d9f73 : 0xf5c5da).fillEllipse(x - 15, 275, 52, 63);
      graphics.fillStyle(region === 1 ? 0xf4d486 : 0xf9d1e7).fillCircle(x + 33, 434, 7);
      graphics.fillCircle(x - 19, 450, 5);
    }
  }
  for (let i = 0; i < 15; i++) {
    const x = wrap(i * 94 - scroll * 1.8, 1410) - 40;
    graphics.fillStyle(region === 0 ? 0xece4ba : 0x739d69).fillEllipse(x, 498, 120, 33);
  }
}
