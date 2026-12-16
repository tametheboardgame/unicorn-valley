import type Phaser from 'phaser';

export function drawSalon(scene: Phaser.Scene, depth: number): void {
  const g = scene.add.graphics({ x: 350, y: 650 }).setName('mane-attraction').setDepth(depth);
  g.fillStyle(0x413355, 0.2).fillEllipse(0, 0, 275, 54);
  g.fillStyle(0xe6c391).fillRoundedRect(-40, -12, 80, 110, 24);
  for (const y of [20, 47, 74]) {
    g.fillStyle(0xf7deb4).fillRoundedRect(-34, y - 10, 68, 20, 8);
  }
  g.fillStyle(0x854568).fillRoundedRect(-115, -126, 230, 132, 18);
  g.fillStyle(0xffe6cd).fillRoundedRect(-109, -124, 218, 122, 15);
  g.fillStyle(0x874063).fillTriangle(-139, -104, 0, -209, 139, -104);
  g.fillStyle(0xe77498).fillTriangle(-122, -111, 0, -200, 122, -111);
  for (const x of [-72, 72]) {
    g.fillStyle(0x6e426f).fillRoundedRect(x - 25, -75, 50, 52, 15);
    g.fillStyle(0xa2e6ed).fillRoundedRect(x - 21, -71, 42, 43, 12);
    g.fillStyle(0xfff6d4)
      .fillRect(x - 2, -71, 4, 44)
      .fillRect(x - 21, -53, 42, 4);
    g.fillStyle(0x6da976).fillEllipse(x, -21, 62, 17);
    for (const dx of [-17, 0, 17]) g.fillStyle(0xed79a7).fillCircle(x + dx, -23, 7);
  }
  g.fillStyle(0x774562).fillRoundedRect(-31, -79, 62, 81, 18);
  g.fillStyle(0xaf78bd).fillRoundedRect(-26, -74, 52, 75, 15);
  g.fillStyle(0xffdf78).fillCircle(16, -30, 5);
  g.fillStyle(0x613657).fillRoundedRect(-122, -130, 244, 42, 20);
  g.lineStyle(3, 0xffd898).strokeRoundedRect(-122, -130, 244, 42, 20);
  scene.add
    .text(350, 541, 'The Mane Attraction', {
      fontFamily: 'system-ui',
      fontStyle: 'bold',
      fontSize: '19px',
      color: '#fff3da',
    })
    .setOrigin(0.5)
    .setDepth(depth + 0.01);
}

export function drawHornsmith(scene: Phaser.Scene): void {
  const g = scene.add.graphics({ x: 155, y: 240 }).setName('hornsmith-workshop').setDepth(3);
  g.fillStyle(0x342b59).fillRoundedRect(-78, -100, 156, 134, 36);
  g.lineStyle(4, 0x917cc9).strokeRoundedRect(-78, -100, 156, 134, 36);
  g.fillStyle(0x316a81).fillRoundedRect(-30, -28, 60, 55, 18);
  g.fillStyle(0xe6c6a6).fillTriangle(-27, -45, 27, -45, 0, 12);
  g.fillStyle(0xb97251).fillCircle(0, -48, 25);
  g.fillStyle(0x489eac).fillTriangle(-29, -56, 13, -94, 29, -56);
  g.fillStyle(0xf2bb65).fillRoundedRect(-28, -63, 56, 10, 5);
  for (const x of [-10, 10]) {
    g.fillStyle(0x302239).fillCircle(x, -46, 3);
    g.lineStyle(2, 0xffd583).strokeCircle(x, -46, 8);
  }
  g.fillStyle(0xffad82).fillEllipse(0, -37, 16, 11);
  g.fillStyle(0x955e59).fillRoundedRect(-72, 1, 144, 31, 8);
  g.fillStyle(0xe8aa70).fillRoundedRect(-74, -2, 148, 10, 4);
  for (const x of [-48, 48]) {
    g.fillStyle(x < 0 ? 0xffce86 : 0xa8eaff).fillTriangle(x - 10, 0, x, -41, x + 10, 0);
    g.lineStyle(2, 0xad79c6).lineBetween(x - 6, -12, x + 4, -19);
  }
  scene.add
    .text(155, 256, 'Hornsmith', { fontFamily: 'system-ui', fontStyle: 'bold' })
    .setOrigin(0.5)
    .setDepth(4);
}
