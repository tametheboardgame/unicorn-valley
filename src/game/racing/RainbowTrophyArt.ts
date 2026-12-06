import Phaser from 'phaser';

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

export function createRainbowTrophy(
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

export function createWoodsTrophy(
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
