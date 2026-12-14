import type { Green, Point } from '../minigames/MoonbeamCourse';
import { advance, pinY, tick, type Ball } from '../minigames/MoonbeamPhysics';
export function paintGreen(
  c: CanvasRenderingContext2D,
  g: Green,
  b: Ball,
  t: number,
  aim: Point | null,
  won: boolean,
) {
  const gold = '#ffdb83',
    ink = '#152044',
    white = '#fff9dd';
  function box(x: number, y: number, w: number, h: number, r: number, fill: string) {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function disc(x: number, y: number, r: number, fill: string) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  function star(x: number, y: number, r: number, fill: string) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      c.lineTo(x + Math.cos(a) * r * (i % 2 ? 0.48 : 1), y + Math.sin(a) * r * (i % 2 ? 0.48 : 1));
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  c.clearRect(-30, -30, 960, 500);
  box(-24, -23, 948, 490, 44, ink);
  box(-20, -19, 940, 478, 40, gold);
  box(-15, -14, 930, 470, 36, '#b66c65');
  box(-12, -9, 924, 462, 32, '#733b56');
  box(-6, -6, 912, 452, 22, ink);
  const turf = c.createLinearGradient(0, 0, 0, 440);
  turf.addColorStop(0, '#086864');
  turf.addColorStop(0.55, '#22987b');
  turf.addColorStop(1, '#14716a');
  c.fillStyle = turf;
  c.fillRect(0, 0, 900, 440);
  c.fillStyle = '#ffffff0b';
  for (let x = 0; x < 900; x += 100) c.fillRect(x, 0, 50, 440);
  for (let i = 0; i < 54; i++)
    star(20 + ((i * 119) % 860), 16 + ((i * 83) % 408), 3 + (i % 5), '#cbffde42');
  for (const p of g.bridges ?? []) {
    box(p.x - 58, 0, 116, 440, 0, '#154480');
    for (let j = 0; j < 440; j += 25)
      for (let i = -40; i <= 40; i += 40)
        box(p.x + i - 12 + 5 * Math.sin(t * 2 + j + i), j, 24, 4, 2, '#69dcff99');
    box(p.x - 67, p.y - 70, 134, 140, 4, ink);
    for (let i = -60; i <= 60; i += 20) box(p.x + i - 9, p.y - 67, 18, 134, 4, '#df9464');
    for (const i of [-1, 0, 1]) star(p.x + i * 40, p.y, 13, white);
  }
  disc(g.tee.x, g.tee.y, 24, '#ffffff42');
  disc(g.tee.x, g.tee.y, 19, '#085d54');
  for (const p of g.pins) {
    const y = pinY(p, t),
      r = p.r;
    if (p.travel) box(p.x - 6, 55, 12, 330, 5, '#12364499');
    disc(p.x, y + 6, r + 2, '#12334688');
    disc(p.x, y, r, ink);
    disc(p.x, y, r - 4, p.spring ? '#ff85c5' : gold);
    disc(p.x, y + 2, r - 10, p.spring ? '#a72977' : '#cf8453');
    disc(p.x, y - 4, r - 11, p.spring ? '#eb509a' : '#ffce78');
    if (p.spring) {
      disc(p.x, y, r * 0.6 + 3 * Math.sin(5 * t), ink);
      star(p.x, y, r * 0.43, gold);
    } else if (p.travel) {
      for (const dir of [-1, 1]) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(p.x - 18, y + dir * 12);
        c.lineTo(p.x, y + dir * 34);
        c.lineTo(p.x + 18, y + dir * 12);
        c.fill();
      }
    } else if (r > 80) {
      for (let i = -3; i <= 3; i++) {
        let a = i * 0.33;
        c.beginPath();
        c.moveTo(p.x, y + 55);
        c.lineTo(p.x + 88 * Math.sin(a), y - 85 * Math.cos(a));
        c.strokeStyle = '#bc6854';
        c.lineWidth = 6;
        c.stroke();
      }
    }
  }
  g.portals?.forEach(({ entry, exit, velocity, colour }, i) => {
    for (const p of [entry, exit]) {
      c.save();
      c.translate(p.x, p.y);
      disc(0, 0, 38, ink);
      disc(0, 0, 35, colour);
      disc(0, 0, 30, ink);
      if (p === entry) {
        for (let j = 0; j < 3; j++) {
          c.strokeStyle = colour;
          c.lineWidth = 4;
          c.beginPath();
          const a = t * 2 + (j * Math.PI * 2) / 3;
          c.arc(0, 0, 23, a, a + 1.45);
          c.stroke();
        }
      } else {
        c.save();
        c.rotate(Math.atan2(velocity.y, velocity.x));
        c.beginPath();
        c.moveTo(17, -10);
        c.lineTo(30, 0);
        c.lineTo(17, 10);
        c.strokeStyle = colour;
        c.lineWidth = 4;
        c.stroke();
        c.restore();
      }
      c.font = 'bold 24px system-ui';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = white;
      c.fillText('ABC'[i], 0, 1);
      c.restore();
    }
  });
  const { x, y } = g.cup;
  disc(x, y, 27, white);
  disc(x, y, 23, ink);
  box(x - 3, y - 85, 6, 83, 3, white);
  c.fillStyle = '#ff5084';
  c.beginPath();
  c.moveTo(x, y - 88);
  c.lineTo(x + 58, y - 70);
  c.lineTo(x, y - 51);
  c.fill();
  star(x + 16, y - 70, 10, white);
  if (aim) {
    const ghost = { ...b, vx: aim.x, vy: aim.y };
    for (let i = 0; i < 96; i++) {
      const event = advance(g, ghost, t + i * tick, b);
      if (i % 6 === 0) disc(ghost.x, ghost.y, 5 - i / 35, white);
      if (event !== 'roll') break;
    }
  }
  if (won) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8 + t;
      star(x + Math.cos(a) * (55 + (i % 2) * 28), y + Math.sin(a) * (55 + (i % 2) * 28), 9, gold);
    }
  } else {
    disc(b.x, b.y + 4, 13, '#10354788');
    disc(b.x, b.y, 11, '#cedaed');
    disc(b.x - 1, b.y - 2, 9, 'white');
  }
}
