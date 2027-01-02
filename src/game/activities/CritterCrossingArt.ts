import type Phaser from 'phaser';
import { critters } from '../../content/valleyCritters';
import { formatShimmers } from '../economy/formatShimmers';
import { ARCADE_ROUND_PRICE } from '../economy/StarlightArcadeService';
import type { ArcadeLayout } from '../minigames/ArcadeLayout';
import { CROSSING_CABINET } from '../world/StarlightArcadeMap';
import { worldDepthForY } from '../world/WorldDepth';
import type { Brush } from './ArcadeArt';

export function loadCrossingArt(scene: Phaser.Scene) {
  for (const c of critters) {
    for (const asset of [c.pose + '-idle', c.pose + '-jump', c.roof]) {
      const key = 'critter-' + asset;
      if (!scene.textures.exists(key))
        scene.load.image(key, '/art/critters/' + asset + (asset === c.roof ? '.svg' : '.png'));
    }
  }
}

export function drawCrossingCabinet(scene: Phaser.Scene, remaining: number) {
  const {
    display: { x, y },
    title,
  } = CROSSING_CABINET;
  const face = scene.add
    .container(x, y)
    .setName('crossing-cabinet')
    .setDepth(worldDepthForY(y + 56));
  const g = scene.add.graphics();
  face.add(g);
  const border = remaining ? 0xd6b3a4 : 0xffe294;
  g.fillStyle(0x332038)
    .fillRoundedRect(-95, -99, 190, 157, 22)
    .fillStyle(0x517d83)
    .fillRoundedRect(-89, -91, 178, 140, 18)
    .fillStyle(0x202643)
    .fillRoundedRect(-78, -53, 156, 68, 11)
    .lineStyle(3, border)
    .strokeRoundedRect(-78, -53, 156, 68, 11)
    .fillStyle(0x644066)
    .fillRoundedRect(-98, 13, 196, 45, 13)
    .fillStyle(0x402543)
    .fillRoundedRect(-99, -97, 198, 41, 16)
    .lineStyle(3, border)
    .strokeRoundedRect(-99, -97, 198, 41, 16);
  for (let i = 0; i < 3; i++) {
    const sprite = scene.add
      .image((i - 1) * 48, -19, 'critter-' + critters[i].pose + '-idle')
      .setDisplaySize(46, 46);
    if (remaining) sprite.setTint(0xb0abc9);
    face.add(sprite);
  }
  for (const offset of [-86, 86])
    for (let i = 0; i < 3; i++) g.fillStyle(border).fillCircle(offset, -40 + i * 21, 3);
  for (const [label, top, size] of [
    [title, -77, 20],
    [remaining ? `Locked · ${3 - remaining}/3 home` : formatShimmers(ARCADE_ROUND_PRICE), 12, 15],
  ] as const)
    face.add(
      scene.add
        .text(0, top, label, {
          fontFamily: 'Arial, sans-serif',
          fontSize: size + 'px',
          fontStyle: 'bold',
          color: '#fff3ca',
        })
        .setOrigin(0.5)
        .setName(top === -77 ? 'crossing-cabinet-title' : 'crossing-cabinet-status'),
    );
}

export function crossingLayout(v: ArcadeLayout, rows: number) {
  // Use the long axis on a short landscape screen. Keep sprites and text upright.
  const across = v.bw > v.bh && v.bh / (rows + 2.34) < v.touch * 1.06;
  const bh = across ? v.bw : v.bh,
    bw = across ? v.bh : v.bw;
  const header = across ? v.margin : v.header,
    margin = across ? v.header : v.margin;
  const gap = Math.min(bw * 0.333, bh * 0.76),
    step = bh / (rows + 2.34);
  const lane = (i: number) => margin + bw / 2 + (i - 1) * gap;
  const row = (i: number) => header + (0.59 + i) * step;
  const point = (i: number, j: number): [number, number] =>
    across ? [row(j), lane(i)] : [lane(i), row(j)];
  return { gap, step, lane, row, point, across, bh, bw, header, margin };
}

export function paintGarden(c: Brush, v: ArcadeLayout, rows: number, level: number) {
  const { lane, row, step, gap, across, bh, bw, header, margin } = crossingLayout(v, rows);
  c.save();
  if (across) c.transform(0, 1, 1, 0, 0, 0);
  const water = c.createLinearGradient(0, header, 0, header + bh);
  water.addColorStop(0, level === 1 ? '#123459' : `hsl(${172 + level * 9},55%,21%)`);
  water.addColorStop(0.54, level === 1 ? '#216d83' : `hsl(${161 + level * 10},48%,33%)`);
  water.addColorStop(1, '#124865');
  c.beginPath();
  c.roundRect(margin, header, bw, bh, 30);
  c.fillStyle = water;
  c.fill();
  c.strokeStyle = '#88e3ce';
  c.lineWidth = 4;
  c.stroke();
  c.clip();
  let seed = 17 * level;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  function oval(x: number, y: number, w: number, h: number, colour: string, angle = 0) {
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 180; i++)
    oval(margin + random() * bw, header + random() * bh, 2 + random() * 18, 1.7, '#90f5ff30');
  const radius = Math.min(step * 0.47, gap * 0.21);
  for (let i = 0; i < 3; i++) {
    const x = lane(i);
    for (let k = 0; k <= rows; k++) {
      const y = row(k);
      c.fillStyle = '#082f49';
      c.fillRect(x - 5, y, 10, step);
      for (let n = 1; n < 5; n++) {
        const py = y + (step * n) / 5;
        oval(x, py + 3, radius * 0.37, step * 0.063, '#1c4258');
        oval(x, py, radius * 0.37, step * 0.063, '#bce3ce');
      }
    }
    for (let k = 0; k <= rows + 1; k++) {
      const y = row(k),
        w = radius * (k === rows + 1 ? 1.95 : 1);
      oval(x, y + 7, w + 6, radius * 0.67 + 4, '#0b3b51');
      oval(x, y + 3, w + 4, radius * 0.67 + 3, '#488867');
      oval(x, y, w + 3, radius * 0.67, '#afdb81');
      oval(x, y, w * 0.8, radius * 0.49, '#68bb88');
      for (let j = 0; j < 12; j++) {
        const a = random() * Math.PI * 2;
        oval(
          x + Math.cos(a) * w * 0.91,
          y + Math.sin(a) * radius * 0.54,
          3,
          2,
          j % 3 ? '#fef1a4' : '#fff9ee',
        );
      }
    }
  }
  for (let edge = 0; edge < 2; edge++) {
    for (let i = 0; i < 42; i++) {
      const x = margin + edge * bw + (1 - edge * 2) * random() * Math.min(gap * 0.22, 85),
        y = header + random() * bh;
      oval(x, y, random() * 19 + 6, 8, ['#15566a', '#2d907c', '#72b77c'][i % 3], random() * 3);
      if (i % 5 === 0) {
        for (let j = 0; j < 5; j++)
          oval(x + Math.cos(j * 1.257) * 6, y + Math.sin(j * 1.257) * 6, 5, 4, '#ffa8ca');
        oval(x, y, 4, 4, '#ffdb8c');
      }
    }
  }
  c.restore();
}
