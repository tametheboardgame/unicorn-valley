import { formatShimmers } from '../economy/formatShimmers';
import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { getUnicornProductionTextureKey } from '../player/UnicornProductionArt';
import { createUiActionHitTarget, createUiText } from '../ui/UiPrimitives';
import { getGrandFinalStandings, type GrandFinalRun } from './GrandFinalRun';
import { paintedRacerKey } from './PaintedRaceRacers';
import { createRacePlate, RACE_CUP_VICTORY_ACTIVE, RACE_RACER_DISPLAY } from './RaceInterface';

const FESTIVAL_COLOURS = [0xffd780, 0xe9a1d4, 0x96dce8, 0xbfa7ef, 0xafe0a2] as const;
const GOLD = 0xffdf8c;
const PURPLE = 0x76548e;

function star(g: Phaser.GameObjects.Graphics, x: number, y: number, radius: number): void {
  g.fillTriangle(x, y - radius, x - radius * 0.28, y, x + radius * 0.28, y);
  g.fillTriangle(x, y + radius, x - radius * 0.28, y, x + radius * 0.28, y);
  g.fillTriangle(x - radius * 0.75, y, x, y - radius * 0.28, x, y + radius * 0.28);
  g.fillTriangle(x + radius * 0.75, y, x, y - radius * 0.28, x, y + radius * 0.28);
}

/** Handheld-scale version of the village's crystal-crowned, four-region trophy. */
function championshipTrophy(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x: 640, y: 215 }).setName('grand-final-championship-trophy');
  for (const side of [-1, 1]) {
    g.lineStyle(11, 0x8b5d53).strokeEllipse(side * 43, -9, 39, 44);
    g.lineStyle(7, 0xf4ce7b).strokeEllipse(side * 43, -10, 39, 44);
    g.lineStyle(2, 0xfff1c0).strokeEllipse(side * 43, -12, 38, 42);
  }
  g.fillStyle(0x9a6b52).fillRoundedRect(-10, 8, 20, 38, 7);
  g.fillStyle(0xffdd91).fillRoundedRect(-6, 10, 9, 32, 4);
  g.fillStyle(0x52395e).fillRoundedRect(-30, 37, 60, 16, 5);
  g.fillStyle(GOLD).fillRoundedRect(-23, 39, 46, 10, 3);
  g.fillStyle(0xad7857).fillRoundedRect(-45, -39, 90, 65, 25);
  g.fillStyle(0xf5bf68).fillRoundedRect(-41, -37, 82, 59, 24);
  for (let i = 0; i < 4; i++) {
    g.fillStyle(FESTIVAL_COLOURS[i + 1]).fillRoundedRect(-30 + i * 16, -24, 13, 31, 5);
    g.fillStyle(0xffffff, 0.45).fillRoundedRect(-28 + i * 16, -21, 3, 23, 2);
  }
  g.fillStyle(0xffe7a5).fillEllipse(0, -37, 82, 17);
  g.fillStyle(0x94614e).fillEllipse(0, -36, 69, 8);
  g.fillStyle(0xffedbf).fillCircle(0, -4, 16);
  g.fillStyle(0x966ac8).fillTriangle(-10, -5, 10, -5, 0, 7);
  g.fillTriangle(-10, -5, 10, -5, 0, -16);
  g.fillStyle(0x9b75db).fillTriangle(-19, -45, 19, -45, 0, -82);
  g.fillStyle(0xd6c7fb).fillTriangle(-19, -45, -3, -48, 0, -82);
  g.fillStyle(0xa0e9e5).fillTriangle(-3, -48, 19, -45, 0, -82);
  return g;
}

function fireworks(
  scene: Phaser.Scene,
  x: number,
  y: number,
  colour: number,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics({ x, y });
  for (let i = 0; i < 20; i++) {
    const angle = (i * Math.PI * 2) / 20;
    const near = 31 + (i % 3) * 7;
    const far = 72 + (i % 4) * 9;
    g.lineStyle(2.5, colour, 0.7).lineBetween(
      Math.cos(angle) * near,
      Math.sin(angle) * near,
      Math.cos(angle) * far,
      Math.sin(angle) * far,
    );
    g.fillStyle(colour, 0.9);
    star(g, Math.cos(angle) * (far + 6), Math.sin(angle) * (far + 6), 3 + (i % 3));
  }
  g.fillStyle(0xfff4d3, 0.8);
  star(g, 0, 0, 10);
  return g;
}

function championshipBackdrop(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(0x241933).fillRect(0, 0, 1280, 720);
  g.fillStyle(0x3d2a57).fillEllipse(640, 270, 1460, 750);
  g.fillStyle(0x63467c, 0.7).fillEllipse(640, 300, 1050, 570);
  g.fillStyle(0x9675a9, 0.2).fillEllipse(640, 340, 740, 530);
  for (let i = 0; i < 76; i++) {
    const x = 24 + ((i * 137) % 1232);
    const y = 18 + ((i * 73) % 300);
    g.fillStyle(FESTIVAL_COLOURS[i % FESTIVAL_COLOURS.length], 0.48);
    star(g, x, y, 2 + (i % 4));
  }
  for (const side of [-1, 1]) {
    const x = 640 + side * 550;
    g.fillStyle(0xffdfb6, 0.09).fillTriangle(x, 150, 640 - 255, 563, 640 + 255, 563);
    g.fillStyle(0xffe4ba, 0.13).fillTriangle(x, 150, 640 - 105, 553, 640 + 105, 553);
    g.fillStyle(0xb39ccf).fillRoundedRect(x - 43, 126, 86, 20, 9);
    g.fillStyle(0xffdf9a).fillRoundedRect(x - 32, 136, 64, 11, 5);
  }
  g.fillStyle(0x4d355f).fillRect(0, 494, 1280, 226);
  g.fillStyle(0x755287).fillEllipse(640, 550, 1230, 222);
  g.fillStyle(0x9c75a1).fillEllipse(640, 550, 1110, 182);
  g.fillStyle(0x563b6f).fillEllipse(640, 548, 1035, 151);
  g.lineStyle(3, 0xeac286, 0.75).strokeEllipse(640, 548, 1110, 182);
  return g;
}

/** The final championship is a separate full-screen scene-owned celebration. It
 * never awards items itself; only the already-saved race result can grant them. */
export function showGrandFinalChampionship(
  scene: Phaser.Scene,
  run: GrandFinalRun,
  worldRewards: boolean,
  shimmers: number,
  onComplete: () => void,
): Phaser.GameObjects.Container {
  const reducedMotion = isReducedMotionEnabled();
  const root = scene.add.container(0, 0).setDepth(100).setName('grand-final-championship');
  root.add(championshipBackdrop(scene));
  scene.data.set(RACE_CUP_VICTORY_ACTIVE, true);

  // Two banks of the same detailed spectator art seen in the race stadium.
  const stand = 'grand-final-painted-stand:finish';
  if (scene.textures.exists(stand)) {
    for (const x of [155, 1125]) {
      root.add(scene.add.image(x, 380, stand).setDisplaySize(570, 160).setAlpha(0.82));
    }
  }
  const stageTrim = scene.add.graphics();
  for (let i = 0; i < 8; i++) {
    const x = 50 + i * 168;
    stageTrim.lineStyle(2, GOLD, 0.9).lineBetween(x, 157, x, 251);
    stageTrim
      .fillStyle(FESTIVAL_COLOURS[i % FESTIVAL_COLOURS.length])
      .fillTriangle(x, 162, x + 52, 175, x, 189);
  }
  stageTrim.fillStyle(0x3b254f, 0.98).fillRoundedRect(196, 22, 888, 117, 28);
  stageTrim.lineStyle(3, GOLD, 0.9).strokeRoundedRect(196, 22, 888, 117, 28);
  stageTrim.fillStyle(0xffdc8c, 0.2).fillEllipse(640, 214, 187, 174);
  stageTrim.lineStyle(2, GOLD, 0.7).strokeCircle(640, 207, 76);
  root.add(stageTrim);

  const title = scene.add.container(0, 0, [
    createUiText(scene, 640, 43, 'VALLEY GRAND FINAL', {
      color: '#e9c8ff',
      fontSize: '17px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
    createUiText(scene, 640, 84, 'CHAMPION OF THE VALLEY!', {
      color: '#fff0ba',
      fontSize: '48px',
      fontStyle: 'bold',
      align: 'center',
      stroke: '#523461',
      strokeThickness: 3,
    })
      .setOrigin(0.5)
      .setName('grand-final-champion-title'),
    createUiText(scene, 640, 119, 'You conquered land, sea and the Grand Prix!', {
      color: '#f2dbff',
      fontSize: '20px',
    }).setOrigin(0.5),
  ]);
  root.add(title);

  const bursts = [
    fireworks(scene, 145, 196, 0xf4b5dd),
    fireworks(scene, 1135, 193, 0x9cdef0),
    fireworks(scene, 350, 213, GOLD),
    fireworks(scene, 930, 211, 0xd6b7fa),
  ];
  root.add(bursts);
  const trophy = championshipTrophy(scene);
  root.add(trophy);

  const standings = getGrandFinalStandings(run);
  const medallists = [2, 1, 3].map((place, index) => {
    const racer = standings[place - 1].racer;
    const winner = place === 1;
    const x = [310, 640, 970][index];
    const floor = 554;
    const height = winner ? 139 : place === 2 ? 98 : 82;
    const w = winner ? 236 : 196;
    const y = floor - height;
    const art = scene.add.graphics();
    art.fillStyle(0x291b3d, 0.27).fillEllipse(x, floor + 7, w + 30, 30);
    art.fillStyle(winner ? 0xa96f45 : 0x4b365f).fillRoundedRect(x - w / 2, y, w, height, 12);
    art
      .fillStyle(winner ? 0xf8c66c : PURPLE)
      .fillRoundedRect(x - w / 2 + 6, y + 7, w - 12, height - 13, 10);
    art.fillStyle(winner ? 0xffeda8 : 0xc1a8db).fillRoundedRect(x - w / 2 + 3, y, w - 6, 16, 8);
    const medal = scene.add
      .circle(x, y + 39, winner ? 24 : 19, [GOLD, 0xe1e0f6, 0xf0b182][place - 1])
      .setStrokeStyle(3, winner ? 0xb77f4d : 0x795e85);
    const texture = winner ? 'grand-final-player' : paintedRacerKey(racer.id);
    const pony = scene.add
      .sprite(x, y + 2, getUnicornProductionTextureKey(texture, 'idle'))
      .setOrigin(0.5, RACE_RACER_DISPLAY.originY)
      .setDisplaySize(winner ? 270 : 203, winner ? 219 : 165)
      .setName(`grand-final-championship-medallist:${racer.id}`);
    const plate = createRacePlate(scene, x, y + height - 22, w - 18, 36, winner ? 'gold' : 'plum');
    return scene.add.container(0, 0, [
      art,
      pony,
      medal,
      createUiText(scene, x, y + 39, String(place), {
        color: '#4b3456',
        fontSize: winner ? '29px' : '23px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
      plate,
      createUiText(scene, x, y + height - 22, racer.name, {
        color: winner ? '#493052' : '#fff2d6',
        fontSize: winner ? '23px' : '20px',
        fontStyle: 'bold',
        wordWrap: { width: w - 24 },
        align: 'center',
      }).setOrigin(0.5),
    ]);
  });
  root.add(medallists);

  const confetti = Array.from({ length: 64 }, (_, i) => {
    const x = 23 + ((i * 173) % 1230);
    const y = 147 + ((i * 47) % 401);
    return scene.add
      .rectangle(x, y, 5 + (i % 4), 9 + (i % 5), FESTIVAL_COLOURS[i % FESTIVAL_COLOURS.length])
      .setAngle((i * 37) % 180)
      .setAlpha(0.8);
  });
  root.add(confetti);

  root.add(createRacePlate(scene, 640, 596, 920, 48, 'plum'));
  root.add(
    createUiText(
      scene,
      640,
      596,
      worldRewards
        ? `Grand Champion Trophy  ·  Champion Unicart${shimmers ? `  ·  +${formatShimmers(shimmers)}` : ''}`
        : 'Practice championship won! Adventure rewards are unchanged.',
      { color: '#fff1cd', fontSize: '21px', fontStyle: 'bold', align: 'center' },
    ).setOrigin(0.5),
  );
  const button = createRacePlate(scene, 640, 665, 338, 62, 'gold');
  button.add(
    createUiText(scene, 0, 0, 'Continue to results', {
      color: '#4d3454',
      fontSize: '24px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
  );
  root.add(button);
  // Block clicks on the underlying race; the only active action is Continue.
  const blocker = scene.add.zone(640, 360, 1280, 720).setDepth(101).setInteractive();
  const target = createUiActionHitTarget(
    scene,
    640,
    665,
    338,
    62,
    'grand-final-champion-continue',
  ).setDepth(102);
  const close = () => {
    if (!root.active) return;
    root.destroy(true);
    onComplete();
  };
  target.once('pointerup', close);
  const onKey = (event: KeyboardEvent) => {
    if (!['Escape', 'Enter', 'Space'].includes(event.code)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) close();
  };
  globalThis.addEventListener('keydown', onKey, true);

  if (!reducedMotion) {
    title.setAlpha(0);
    scene.tweens.add({ targets: title, alpha: 1, duration: 400, ease: 'Sine.Out' });
    trophy.setAlpha(0).setScale(0.7);
    scene.tweens.add({
      targets: trophy,
      alpha: 1,
      scale: 1,
      duration: 700,
      delay: 250,
      ease: 'Cubic.Out',
    });
    for (const [index, podium] of medallists.entries()) {
      podium.y += 60;
      podium.setAlpha(0);
      scene.tweens.add({
        targets: podium,
        y: 0,
        alpha: 1,
        duration: 650,
        delay: 400 + index * 180,
        ease: 'Cubic.Out',
      });
    }
    for (const [index, burst] of bursts.entries()) {
      burst.setScale(0.18).setAlpha(0);
      scene.tweens.add({
        targets: burst,
        scale: 1,
        alpha: 0.9,
        delay: 420 + index * 310,
        duration: 950,
        ease: 'Cubic.Out',
        yoyo: true,
      });
    }
    for (const [index, piece] of confetti.entries()) {
      const finalY = piece.y;
      piece.y = -24 - (index % 8) * 22;
      scene.tweens.add({
        targets: piece,
        y: finalY,
        angle: piece.angle + 220,
        delay: 300 + (index % 12) * 70,
        duration: 1600 + (index % 6) * 170,
        ease: 'Sine.Out',
      });
    }
  }
  const audio = getVerticalSliceAudio();
  audio.enterScene('RaceScene', false);
  audio.playSfx('quest-complete');
  root.once('destroy', () => {
    scene.data.remove(RACE_CUP_VICTORY_ACTIVE);
    globalThis.removeEventListener('keydown', onKey, true);
    scene.tweens.killTweensOf([title, trophy, ...medallists, ...bursts, ...confetti]);
    blocker.destroy();
    target.destroy();
  });
  return root;
}
