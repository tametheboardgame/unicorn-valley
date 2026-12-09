import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { ensurePaintedRacerFrames } from '../racing/PaintedRaceRacers';
import { RAINBOW_RUN_NPC_RACERS } from '../racing/RaceCompetition';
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

/** Four deliberately stylised window landscapes, moving with the carriage clock. */
export function drawGrandFinalWindow(
  graphics: Phaser.GameObjects.Graphics,
  region: number,
  scroll: number,
): void {
  const palettes = [
    { sky: 0xa7dcea, hill: 0xf0d49a, ground: 0x71bcc8, tree: 0xd5a96e },
    { sky: 0xb9d6cb, hill: 0x6a9b83, ground: 0x406f58, tree: 0x436b60 },
    { sky: 0xc4c8ed, hill: 0x8396c3, ground: 0x80b9c2, tree: 0x9d7bcc },
    { sky: 0xb9e4ef, hill: 0x9bd2a1, ground: 0x79b783, tree: 0xe8a9c9 },
  ];
  const p = palettes[region];
  graphics.clear().fillStyle(p.sky).fillRect(100, 126, 1080, 260);
  graphics.fillStyle(0xffefba).fillCircle(1050, 177, 32);
  for (let i = 0; i < 8; i++) {
    const x = 100 + ((i * 180 - scroll * 0.35 + 1260) % 1260);
    graphics.fillStyle(p.hill).fillEllipse(x, 283, 330, 126);
  }
  graphics.fillStyle(p.ground).fillRect(100, 275, 1080, 111);
  for (let i = 0; i < 10; i++) {
    const x = 100 + ((i * 125 - scroll + 2500) % 1250);
    if (x < 124 || x > 1156) continue;
    if (region === 0) {
      graphics
        .lineStyle(4, 0xe5fbef, 0.8)
        .lineBetween(x - 18, 309 + (i % 3) * 17, x + 24, 309 + (i % 3) * 17);
    } else if (region === 2) {
      graphics.fillStyle(p.tree).fillTriangle(x - 18, 338, x, 280, x + 24, 338);
      graphics.fillStyle(0xe7dcff).fillTriangle(x, 280, x + 4, 330, x + 24, 338);
    } else {
      graphics.fillStyle(0x8c6b57).fillRect(x - 6, 260, 12, 82);
      graphics.fillStyle(p.tree).fillCircle(x, 256, region === 1 ? 40 : 29);
    }
  }
}
