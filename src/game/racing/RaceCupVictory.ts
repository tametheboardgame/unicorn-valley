import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import type { SaveGame } from '../save/saveSchema';
import { createUiText } from '../ui/UiPrimitives';
import { ensurePaintedRacerFrames } from './PaintedRaceRacers';
import { cupPodiumAnnouncement, mountPodiumAnnouncement } from './PodiumAnnouncer';
import { RAINBOW_RUN_NPC_RACERS } from './RaceCompetition';
import { RACE_HUB_CUPS, type RaceHubCup } from './RaceHubCups';
import {
  createRaceNameTag,
  createRacePlate,
  RACE_CUP_VICTORY_ACTIVE,
  RACE_RACER_DISPLAY,
} from './RaceInterface';
import { getRainbowCupPoints } from './RainbowCupPoints';
import { createRegionalCupTrophy } from './RainbowTrophyArt';

const CENTRE = GAME_WIDTH / 2;
const PLAYER_TEXTURE = 'race-cup-victory-player';
const MEDALS = [0xffdb80, 0xe2e0ff, 0xf4ba8e];
const MODAL_DEPTH = 20_700;
const CEREMONY_DURATION_MS = 5800;

export function showRaceCupVictory(
  scene: Phaser.Scene,
  save: SaveGame,
  cup: RaceHubCup,
  onComplete: () => void,
  ticketIssuedNow = false,
  prize = '',
): void {
  const reducedMotion = isReducedMotionEnabled();
  const { title } = RACE_HUB_CUPS[cup];
  const cupResult = getRainbowCupPoints(save, cup);
  const announcement = cupPodiumAnnouncement(cupResult.standings, cupResult.complete);
  const medalPositions = cupResult.standings
    .filter(({ rank }) => rank <= 3)
    .sort((a, b) => [2, 1, 3].indexOf(a.rank) - [2, 1, 3].indexOf(b.rank));
  const titleText = createUiText(scene, CENTRE, 92, `${title} champion!`, {
    color: '#fff4cf',
    fontSize: '44px',
    fontStyle: 'bold',
    align: 'center',
  }).setOrigin(0.5);
  const subtitle = createUiText(
    scene,
    CENTRE,
    146,
    [
      ticketIssuedNow
        ? 'All 16 events complete! Your trophy and Express Ticket are in your Bag.'
        : 'Your trophy is in your Bag.',
      prize,
    ]
      .filter(Boolean)
      .join('   ·   '),
    { color: '#f0dafb', fontSize: '21px' },
  ).setOrigin(0.5);

  const backdrop = scene.add.graphics();
  backdrop.fillStyle(0x2c1c42).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  backdrop.fillStyle(0x4e3765).fillEllipse(CENTRE, 324, 1080, 660);
  backdrop
    .fillStyle(0xffedbf, 0.075)
    .fillTriangle(233, 0, 100, 580, 746, 580)
    .fillTriangle(1047, 0, 534, 580, 1180, 580);
  backdrop.fillStyle(0x5c3e6d).fillEllipse(CENTRE, 555, 1200, 220);
  backdrop.fillStyle(0x7d547f).fillEllipse(CENTRE, 540, 875, 130);
  backdrop.lineStyle(3, 0xc59abf, 0.7).strokeEllipse(CENTRE, 540, 875, 130);
  const sparkles = scene.add.graphics();
  const colours = [0xffd686, 0xeda3ce, 0x9cdbe5, 0xc5a2f2];
  for (let index = 0; index < 36; index += 1) {
    const left = index % 2 === 0;
    const offset = 164 + ((index * 53) % 410);
    const x = CENTRE + (left ? -offset : offset);
    const y = 185 + ((index * 47) % 238);
    sparkles.fillStyle(colours[index % colours.length], index % 3 ? 0.72 : 1);
    sparkles.fillCircle(x, y, 2 + (index % 4));
  }
  const trophy = createRegionalCupTrophy(scene, cup, CENTRE, 241, 1.02);
  trophy.setName('race-cup-victory-trophy');
  const root = scene.add
    .container(0, 0, [backdrop, sparkles, titleText, subtitle, trophy])
    .setName('race-cup-victory')
    .setScrollFactor(0)
    .setDepth(MODAL_DEPTH);
  scene.data.set(RACE_CUP_VICTORY_ACTIVE, true);
  if (announcement) {
    root.add(
      createUiText(
        scene,
        CENTRE,
        178,
        `Announcer: ${announcement.speech} · ${announcement.result}`,
        { color: '#ffdf9e', fontSize: '16px', align: 'center' },
      )
        .setOrigin(0.5)
        .setName('race-announcer-caption'),
    );
  }

  createUnicornAppearanceTexture(
    scene,
    PLAYER_TEXTURE,
    parseUnicornAppearance(save.profile.appearance),
  );
  const medallists = medalPositions.map(({ name, points, rank }, index) => {
    const x = CENTRE + (index - (medalPositions.length - 1) / 2) * 192;
    const height = [126, 98, 78][rank - 1];
    const floor = 558;
    const npc = RAINBOW_RUN_NPC_RACERS.find((racer) => racer.name === name);
    const texture = npc ? ensurePaintedRacerFrames(scene, npc.id) : PLAYER_TEXTURE;
    const pony = scene.add
      .sprite(x, floor - height + 5, texture)
      .setDisplaySize(154, 125)
      .setOrigin(0.5, RACE_RACER_DISPLAY.originY);
    const tag = createRaceNameTag(scene, x, floor - height - 103, name, npc?.tint ?? 0xffd97b, 0);
    const podium = createRacePlate(
      scene,
      x,
      floor - height / 2,
      155,
      height,
      rank === 1 ? 'gold' : 'purple',
      18,
    );
    const medal = scene.add
      .circle(x, floor - height + 31, 16, MEDALS[rank - 1])
      .setStrokeStyle(2, 0x7b4e70);
    const rankLabel = createUiText(scene, x, floor - height + 31, String(rank), {
      color: '#4d2f54',
      fontSize: '20px',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    const pointsLabel = createUiText(scene, x, floor - height + 61, `${points} pts`, {
      color: rank === 1 ? '#4d2f54' : '#fff3dc',
      fontSize: '15px',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    return scene.add
      .container(0, 0, [podium, pony, medal, rankLabel, pointsLabel, tag.plate, tag.label])
      .setName(`race-cup-victory-medallist:${name}`);
  });
  root.add(medallists);
  if (ticketIssuedNow) {
    const ticket = createRacePlate(scene, 1015, 238, 320, 138, 'gold', 16).setName(
      'grand-final-ceremony-ticket',
    );
    const punch = scene.add.graphics();
    punch.lineStyle(2, 0x8a6151, 0.7);
    for (let y = -58; y < 60; y += 12) punch.lineBetween(-114, y, -114, y + 6);
    ticket.add([
      punch,
      createUiText(scene, -136, 0, '✦', {
        color: '#6d485a',
        fontSize: '30px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
      createUiText(scene, 17, -41, 'UNICORN LAND RAIL', {
        color: '#6d485a',
        fontSize: '13px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
      createUiText(scene, 17, -8, 'Grand Final Express', {
        color: '#493053',
        fontSize: '20px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
      createUiText(scene, 17, 20, 'RETURN TICKET', {
        color: '#493053',
        fontSize: '14px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
      createUiText(scene, 17, 44, 'Starlight Station · Platform 1', {
        color: '#6d485a',
        fontSize: '13px',
      }).setOrigin(0.5),
    ]);
    root.add(ticket);
  }

  const button = createRacePlate(scene, CENTRE, 632, 272, 60, 'gold');
  button.add(
    createUiText(scene, 0, 0, 'Back to Race Hub', {
      color: '#4d2f54',
      fontSize: '24px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
  );
  root.add(button);
  root.add(
    createUiText(
      scene,
      CENTRE,
      683,
      ticketIssuedNow ? 'Your next stop: Starlight Station!' : 'Returning to the race gate…',
      { color: '#f0dafb', fontSize: '16px' },
    ).setOrigin(0.5),
  );
  const blocker = scene.add
    .zone(CENTRE, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT)
    .setScrollFactor(0)
    .setDepth(MODAL_DEPTH + 1)
    .setInteractive();
  const action = scene.add
    .zone(CENTRE, 632, 272, 60)
    .setName('race-cup-victory-continue')
    .setScrollFactor(0)
    .setDepth(MODAL_DEPTH + 2);

  const close = (): void => {
    if (!root.active) return;
    root.destroy(true);
    onComplete();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (
      !['Escape', 'Enter', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
        event.code,
      )
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (
      !event.repeat &&
      (event.code === 'Escape' || (event.code === 'Enter' && action.input?.enabled))
    )
      close();
  };
  const animate = (
    targets: (Phaser.GameObjects.Container | Phaser.GameObjects.Graphics)[],
    delay: number,
    drift: number,
  ): void => {
    targets.forEach((target) => {
      target.setAlpha(0);
    });
    scene.tweens.add({
      targets,
      alpha: 1,
      y: `-=${drift}`,
      delay,
      duration: 420,
      ease: 'Cubic.Out',
    });
  };

  if (!reducedMotion) {
    trophy.y += 20;
    animate([trophy, sparkles], 110, 20);
    for (const [index, medallist] of medallists.entries()) {
      medallist.y += 22;
      animate([medallist], 310 + index * 100, 22);
    }
    button.y += 8;
    animate([button], 790, 8);
  }
  const ready = scene.time.delayedCall(reducedMotion ? 0 : 1080, () => {
    action.setInteractive({ useHandCursor: true }).once('pointerdown', close);
  });
  const automaticReturn = scene.time.delayedCall(
    ticketIssuedNow ? 12000 : CEREMONY_DURATION_MS,
    close,
  );
  getVerticalSliceAudio().playSfx('quest-complete');
  mountPodiumAnnouncement(scene, root, announcement);
  globalThis.addEventListener('keydown', onKeyDown, true);
  root.once('destroy', () => {
    scene.data.remove(RACE_CUP_VICTORY_ACTIVE);
    globalThis.removeEventListener('keydown', onKeyDown, true);
    ready.remove();
    automaticReturn.remove();
    scene.tweens.killTweensOf([trophy, sparkles, button, ...medallists]);
    action.destroy();
    blocker.destroy();
  });
}
