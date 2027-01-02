import { formatShimmers } from '../economy/formatShimmers';
import type Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { getUnicornProductionTextureKey } from '../player/UnicornProductionArt';
import { createUiActionHitTarget, createUiText } from '../ui/UiPrimitives';
import { getGrandFinalStandings, type GrandFinalRun } from './GrandFinalRun';
import { paintedRacerKey } from './PaintedRaceRacers';
import { competitivePodiumAnnouncement, mountPodiumAnnouncement } from './PodiumAnnouncer';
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
  scene.data.set(RACE_CUP_VICTORY_ACTIVE, true);
  root.add(
    scene.textures.exists('championship')
      ? scene.add.image(640, 360, 'championship').setDisplaySize(1280, 720)
      : championshipBackdrop(scene),
  );
  const trim = scene.add.graphics();
  trim.fillStyle(0x341c4f, 0.87).fillRoundedRect(222, 17, 836, 87, 37);
  trim.lineStyle(3, GOLD, 0.93).strokeRoundedRect(222, 17, 836, 87, 37);
  for (let i = 9; i > 0; i--) trim.fillStyle(0xffe9a0, 0.052).fillCircle(640, 172, 10 + i * 10);
  for (const x of [272, 1008]) star(trim.fillStyle(GOLD), x, 60, 15);
  root.add(trim);
  const title = scene.add.container(0, 0, [
    createUiText(scene, 640, 39, 'VALLEY GRAND FINAL', {
      color: '#ffe1fa',
      fontSize: '16px',
      fontStyle: 'bold',
    }).setOrigin(0.5),
    createUiText(scene, 640, 72, 'CHAMPION OF THE VALLEY!', {
      color: '#fff0bb',
      fontSize: '42px',
      fontStyle: 'bold',
      stroke: '#593765',
      strokeThickness: 3,
    })
      .setOrigin(0.5)
      .setName('grand-final-champion-title'),
  ]);
  root.add(title);
  const bursts = [
    fireworks(scene, 145, 196, 0xf4b5dd),
    fireworks(scene, 1135, 193, 0x9cdef0),
    fireworks(scene, 350, 213, GOLD),
    fireworks(scene, 930, 211, 0xd6b7fa),
  ];
  root.add(bursts);
  const trophy = scene.textures.exists('grand-prix')
    ? scene.add
        .container(640, 170, [scene.add.image(0, 0, 'grand-prix', 'cup').setDisplaySize(135, 131)])
        .setName('grand-final-championship-trophy')
    : championshipTrophy(scene).setY(169);
  root.add(trophy);

  const standings = getGrandFinalStandings(run);
  const announcement = competitivePodiumAnnouncement(
    standings.map(({ racer, place }) => ({
      name: racer.name,
      place,
      isPlayer: racer.id === 'player',
      finished: racer.finishTimeSeconds !== null,
    })),
    worldRewards ? 'grand-final' : 'practice',
  );
  if (announcement)
    root.add(
      createUiText(scene, 640, 242, `Announcer: ${announcement.speech} · ${announcement.result}`, {
        color: '#ffdf9e',
        fontSize: '16px',
        align: 'center',
        backgroundColor: '#341c4f',
      })
        .setOrigin(0.5)
        .setName('race-announcer-caption'),
    );
  const medallists = [2, 1, 3].map((place, index) => {
    const racer = standings[place - 1].racer;
    const winner = place === 1;
    const x = [367, 640, 913][index];
    const floor = 554;
    const height = winner ? 154 : place === 2 ? 125 : 107;
    const w = winner ? 280 : 236;
    const y = floor - height;
    const art = scene.add.graphics();
    const metal = [GOLD, 0xe6ecff, 0xffbf94][place - 1];
    const shadow = [0x995020, 0x675993, 0xa05543][place - 1];
    const medalY = y + (height - 35) / 2;
    art.fillStyle(0x291b3d, 0.34).fillEllipse(x, floor + 6, w + 38, 26);
    art.fillStyle(0x3a254b).fillRoundedRect(x - w / 2, y, w, height, 18);
    art.lineStyle(3, metal).strokeRoundedRect(x - w / 2, y, w, height, 18);
    art
      .fillStyle(winner ? 0x753a88 : PURPLE)
      .fillRoundedRect(x - w / 2 + 7, y + 8, w - 14, height - 18, 13);
    art.fillStyle(shadow).fillRoundedRect(x - w / 2 - 3, y - 3, w + 6, 17, 8);
    art.fillStyle(metal).fillRoundedRect(x - w / 2 - 4, y - 5, w + 8, 13, 7);
    art.fillStyle(0xffffff, 0.65).fillRoundedRect(x - w / 2 + 4, y - 5, w - 8, 4, 2);
    for (const side of [-1, 1]) {
      const post = x + side * (w / 2 - 12);
      art.fillStyle(metal).fillRoundedRect(post - 3, y + 11, 6, height - 19, 3);
      star(art.fillStyle(metal), x + side * 74, medalY, 9);
      star(art.fillStyle(metal), x + side * 89, medalY - 9, 4);
      const edge = x + side * 17;
      art
        .fillStyle(0xa32974)
        .fillTriangle(edge, medalY, x, medalY + 14, x + side * 38, medalY + 25);
    }
    const r = winner ? 32 : 23;
    const medal = scene.add.circle(x, medalY, r, metal).setStrokeStyle(4, shadow);
    const rim = scene.add.circle(x, medalY, r - 4, 0, 0).setStrokeStyle(2, 0xfff8de);
    const texture = winner ? 'grand-final-player' : paintedRacerKey(racer.id);
    const pony = scene.add
      .sprite(x, y + 2, getUnicornProductionTextureKey(texture, 'idle'))
      .setOrigin(0.5, RACE_RACER_DISPLAY.originY)
      .setDisplaySize(winner ? 254 : 201, winner ? 206 : 163)
      .setFlipX(place === 3)
      .setName(`grand-final-championship-medallist:${racer.id}`);
    const plate = createRacePlate(scene, x, floor - 24, w - 34, 36, winner ? 'gold' : 'plum');
    return scene.add.container(0, 0, [
      art,
      pony,
      medal,
      rim,
      createUiText(scene, x, medalY, String(place), {
        color: '#4b3456',
        fontSize: winner ? '29px' : '23px',
        fontStyle: 'bold',
      }).setOrigin(0.5),
      plate,
      createUiText(scene, x, floor - 24, racer.name, {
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
    const x = i % 2 === 0 ? 20 + ((i * 173) % 255) : 1005 + ((i * 179) % 250);
    const y = 147 + ((i * 47) % 401);
    return scene.add
      .rectangle(x, y, 5 + (i % 4), 9 + (i % 5), FESTIVAL_COLOURS[i % FESTIVAL_COLOURS.length])
      .setAngle((i * 37) % 180)
      .setAlpha(0.8);
  });
  root.add(confetti);

  root.add(createRacePlate(scene, 640, 596, worldRewards ? 830 : 510, 46, 'plum'));
  root.add(
    createUiText(
      scene,
      640,
      596,
      worldRewards
        ? `Grand Champion Trophy  ·  Champion Unicart${shimmers ? `  ·  +${formatShimmers(shimmers)}` : ''}`
        : 'Practice win · Adventure progress unchanged',
      { color: '#fff1cd', fontSize: '20px', fontStyle: 'bold', align: 'center' },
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
  mountPodiumAnnouncement(scene, root, announcement);
  root.once('destroy', () => {
    scene.data.remove(RACE_CUP_VICTORY_ACTIVE);
    globalThis.removeEventListener('keydown', onKey, true);
    scene.tweens.killTweensOf([title, trophy, ...medallists, ...bursts, ...confetti]);
    blocker.destroy();
    target.destroy();
  });
  return root;
}
