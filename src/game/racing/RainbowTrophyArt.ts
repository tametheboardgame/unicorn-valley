import Phaser from 'phaser';
import type { RaceHubCup } from './RaceHubCups';

const RAINBOW = [0xf392b1, 0xffb28f, 0xffdc88, 0xaee3ae, 0x8ad9e1, 0xbc9be7];
const OUTLINE = 0x6c4761;

function bowlHalfWidth(y: number): number {
  const t = (y + 50) / 78;
  return 13 + 45 * Math.sqrt(Math.max(0, 1 - t * t));
}

function traceBowlBand(art: Phaser.GameObjects.Graphics, top: number, bottom: number): void {
  art.beginPath();
  art.moveTo(-bowlHalfWidth(top), top);
  for (let i = 1; i <= 16; i += 1) {
    const y = top + ((bottom - top) * i) / 16;
    art.lineTo(-bowlHalfWidth(y), y);
  }
  for (let i = 16; i >= 0; i -= 1) {
    const y = top + ((bottom - top) * i) / 16;
    art.lineTo(bowlHalfWidth(y), y);
  }
  art.closePath();
}

function createRainbowTrophy(
  scene: Phaser.Scene,
  x: number,
  y: number,
  scale = 1,
): Phaser.GameObjects.Graphics {
  const art = scene.add.graphics({ x, y }).setScale(scale);
  art.fillStyle(0x483146, 0.18).fillEllipse(0, 65, 128, 16);
  for (const side of [-1, 1]) {
    art.lineStyle(17, OUTLINE).strokeEllipse(side * 58, -25, 47, 52);
    art.lineStyle(10, 0xf6c369).strokeEllipse(side * 58, -25, 47, 52);
    art.lineStyle(3, 0xffe7ab).strokeEllipse(side * 59, -27, 47, 52);
  }
  art.fillStyle(OUTLINE).fillRoundedRect(-19, 11, 38, 47, 14);
  art.fillStyle(0xd99b54).fillRoundedRect(-13, 13, 26, 45, 10);
  art.fillStyle(0xffe09a).fillRoundedRect(-8, 15, 11, 39, 5);
  art.fillStyle(OUTLINE).fillRoundedRect(-54, 40, 108, 27, 9);
  art.fillStyle(0x7d5083).fillRoundedRect(-49, 44, 98, 17, 6);
  art.fillStyle(0xf8cc75).fillRoundedRect(-26, 48, 52, 10, 5);
  art.lineStyle(2, 0xffefb1).lineBetween(-16, 50, 16, 50);

  for (const [index, colour] of RAINBOW.entries()) {
    const top = -50 + index * 13;
    traceBowlBand(art, top, top + 13);
    art.fillStyle(colour).fillPath();
  }
  traceBowlBand(art, -50, 28);
  art.lineStyle(4, OUTLINE).strokePath();
  art.fillStyle(OUTLINE).fillEllipse(0, -50, 122, 27);
  art.fillStyle(0xffdb8c).fillEllipse(0, -51, 113, 22);
  art.fillStyle(0xb77869).fillEllipse(0, -50, 96, 13);
  art.lineStyle(2, 0xffe9a6).strokeEllipse(0, -51, 109, 20);
  art.fillStyle(0xffffff, 0.35).fillRoundedRect(-39, -36, 9, 42, 4);
  art.fillStyle(0xffedaa).fillCircle(0, -8, 18);
  art.lineStyle(2, 0x9e6d72).strokeCircle(0, -8, 18);
  const star = [
    [0, -22],
    [4, -12],
    [14, -8],
    [4, -4],
    [0, 6],
    [-4, -4],
    [-14, -8],
    [-4, -12],
  ];
  art.fillStyle(0xffffff).fillPoints(
    star.map(([x, y]) => new Phaser.Math.Vector2(x, y)),
    true,
  );
  return art;
}

function createWoodsTrophy(
  scene: Phaser.Scene,
  x: number,
  y: number,
  scale = 1,
): Phaser.GameObjects.Graphics {
  const art = scene.add.graphics({ x, y }).setScale(scale);
  const outline = 0x35473a;
  const gold = 0xe6bd76;

  art.fillStyle(outline, 0.24).fillEllipse(0, 65, 134, 15);
  art.fillStyle(0x49362d).fillRoundedRect(-55, 41, 110, 25, 9);
  art.fillStyle(0x78573e).fillRoundedRect(-50, 44, 100, 16, 6);
  art.fillStyle(gold).fillRoundedRect(-23, 48, 46, 9, 4);
  art.fillStyle(outline).fillRoundedRect(-18, 10, 36, 39, 12);
  art.fillStyle(0xbd8c50).fillRoundedRect(-13, 13, 26, 34, 10);
  art.fillStyle(gold).fillRoundedRect(-8, 15, 8, 31, 4);

  for (const side of [-1, 1]) {
    art.beginPath();
    art.moveTo(side * 43, 6);
    art.lineTo(side * 70, -3);
    art.lineTo(side * 87, -31);
    art.lineTo(side * 87, -49);
    art.lineTo(side * 61, -41);
    art.lineTo(side * 47, -24);
    art.closePath();
    art.fillStyle(0x7ba368).fillPath();
    art.lineStyle(4, outline).strokePath();
    art.lineStyle(2, 0xe0cd8e).lineBetween(side * 55, -9, side * 78, -39);
    art.lineBetween(side * 65, -23, side * 65, -35);
  }

  traceBowlBand(art, -50, 28);
  art.fillStyle(0x47735b).fillPath();
  art.lineStyle(4, outline).strokePath();
  traceBowlBand(art, -50, -24);
  art.fillStyle(0x699577).fillPath();
  art.fillStyle(outline).fillEllipse(0, -50, 121, 26);
  art.fillStyle(gold).fillEllipse(0, -51, 112, 22);
  art.fillStyle(0x604c35).fillEllipse(0, -50, 93, 12);
  art.lineStyle(2, 0xffe4ae).strokeEllipse(0, -51, 110, 20);

  art.fillStyle(0x315244).fillCircle(0, -8, 22);
  art.lineStyle(2, gold).strokeCircle(0, -8, 21);
  art.fillStyle(0xffdfa0).fillCircle(-3, -8, 15);
  art.fillStyle(0x315244).fillCircle(4, -13, 12);
  art.fillStyle(0xfff0bf).fillCircle(8, -12, 3);
  return art;
}

/** A carved sandcastle, shared by the Beach hub pedestal and Cup ceremony. */
function createBeachTrophy(
  scene: Phaser.Scene,
  x: number,
  y: number,
  scale = 1,
): Phaser.GameObjects.Graphics {
  const art = scene.add.graphics({ x, y }).setScale(scale);
  art.fillStyle(0x8d663f, 0.24).fillEllipse(0, 64, 164, 19);
  art.fillStyle(0x98683f).fillRoundedRect(-82, 45, 164, 22, 8);
  art.fillStyle(0xe6ba7c).fillRoundedRect(-78, 39, 156, 21, 8);
  art.fillStyle(0xf5d99f).fillEllipse(0, 40, 156, 22);
  art.fillStyle(0xb98350).fillRoundedRect(-54, -19, 108, 62, 5);
  art.fillStyle(0xe7bd80).fillRect(-50, -16, 100, 56);
  for (const cx of [-46, 0, 46]) {
    const top = cx === 0 ? -76 : -48;
    art.fillStyle(0xbb884e).fillRoundedRect(cx - 23, top, 46, 92 - (cx === 0 ? 0 : 28), 5);
    art.fillStyle(0xf3d59e).fillRoundedRect(cx - 19, top + 3, 37, 87 - (cx === 0 ? 0 : 28), 4);
    for (const dx of [-14, 0, 14]) {
      art.fillStyle(0xe7bf85).fillRect(cx + dx - 5, top - 8, 10, 17);
    }
    art.fillStyle(0xa57547).fillRoundedRect(cx - 6, top + 21, 12, 21, 6);
    art.fillStyle(0xcaa16b).fillRect(cx - 16, top + 51, 32, 3);
  }
  art.fillStyle(0x98683f).fillRoundedRect(-12, 13, 24, 30, 12);
  art.fillStyle(0x795939).fillRoundedRect(-8, 18, 16, 25, 8);
  art.lineStyle(3, 0x936e44).lineBetween(0, -84, 0, -111);
  art.fillStyle(0x68bdc7).fillTriangle(2, -111, 34, -102, 2, -93);
  for (const [sx, sy, colour] of [
    [-63, 40, 0xffe9cf],
    [64, 39, 0xf3a49c],
    [27, 52, 0xfff0bd],
  ]) {
    art.fillStyle(colour).fillEllipse(sx, sy, 16, 10);
    art.lineStyle(1, 0xb38b64, 0.7).lineBetween(sx, sy - 4, sx, sy + 4);
  }
  return art;
}

/** One trophy for each regional Cup, shared by exhibits, hubs and the podium. */
export function createRegionalCupTrophy(
  scene: Phaser.Scene,
  cup: RaceHubCup,
  x: number,
  y: number,
  scale = 1,
): Phaser.GameObjects.Graphics {
  const create = {
    meadow: createRainbowTrophy,
    crystal: createCrystalTrophy,
    woods: createWoodsTrophy,
    beach: createBeachTrophy,
  }[cup];
  return create(scene, x, y, scale).setData('regional-cup-trophy', cup);
}

function createCrystalTrophy(
  scene: Phaser.Scene,
  x: number,
  y: number,
  scale: number,
): Phaser.GameObjects.Graphics {
  const art = scene.add.graphics({ x, y }).setScale(scale);
  art.fillStyle(0x212c55, 0.24).fillEllipse(0, 65, 144, 17);
  art.fillStyle(0x384269).fillRoundedRect(-59, 36, 118, 29, 8);
  art.fillStyle(0x7783b1).fillRoundedRect(-55, 35, 110, 12, 7);
  art.fillStyle(0x4f5a87).fillRoundedRect(-53, 47, 106, 13, 5);
  art.fillStyle(0xd8d8f5).fillRoundedRect(-24, 48, 48, 9, 3);

  const crystal = (cx: number, tip: number, width: number, base: number, colour: number) => {
    const left = cx - width;
    const right = cx + width;
    const shoulder = tip + 24;
    art
      .beginPath()
      .moveTo(cx, tip)
      .lineTo(right, shoulder)
      .lineTo(right, base - 10)
      .lineTo(cx, base)
      .lineTo(left, base - 10)
      .lineTo(left, shoulder)
      .closePath();
    art.fillStyle(colour).fillPath();
    art.lineStyle(3, 0x304674).strokePath();
    art.fillStyle(0xdfffff, 0.8).fillTriangle(cx, tip + 3, left + 3, shoulder, cx, shoulder + 8);
    art.fillStyle(0x3e74b7, 0.6).fillTriangle(cx, tip + 4, right - 3, shoulder, cx, shoulder + 8);
    art
      .fillStyle(0xe8ffff, 0.43)
      .fillTriangle(left + 3, shoulder, cx, shoulder + 8, left + 3, base - 11);
    art
      .fillStyle(0x495bb2, 0.45)
      .fillTriangle(cx, shoulder + 8, right - 3, base - 11, cx, base - 2);
    art.lineStyle(2, 0xefffff, 0.75).lineBetween(cx, shoulder + 8, cx, base - 4);
  };

  crystal(-40, -29, 17, 38, 0x9ca7ed);
  crystal(38, -43, 19, 38, 0xb6a9f2);
  crystal(1, -91, 29, 43, 0x82d2ed);
  crystal(-24, -7, 11, 43, 0xafe9ee);
  crystal(24, -13, 12, 43, 0x8cd4f4);
  art.lineStyle(2, 0xfff5e2).lineBetween(-41, -62, -41, -48).lineBetween(-48, -55, -34, -55);
  art.lineBetween(49, -74, 49, -57).lineBetween(41, -65, 57, -65);
  return art;
}
