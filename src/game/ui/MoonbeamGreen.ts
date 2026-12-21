import { shell, jewel, line, gradient, halo } from '../activities/ArcadeArt';
import type { Green, Point } from '../minigames/MoonbeamCourse';
import { advance, pinY, tick, type Ball } from '../minigames/MoonbeamPhysics';
export function paintGreen(
  c: CanvasRenderingContext2D,
  g: Green,
  b: Ball,
  t: number,
  aim: Point | null,
  won: boolean,
  reduced = false,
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
  const clock = reduced ? 0 : t;
  const palette = g.portals
    ? ['#272362', '#26608b', '#303072']
    : g.bridges
      ? ['#145a68', '#248885', '#125661']
      : g.pins.some((p) => p.travel)
        ? ['#15577d', '#279c9f', '#124c76']
        : g.pins.some((p) => p.spring)
          ? ['#323b79', '#377498', '#24306a']
          : g.pins.length
            ? ['#086566', '#298a7f', '#116960']
            : ['#075b59', '#1d9679', '#10595c'];
  c.fillStyle = gradient(c, 0, 440, ...palette);
  c.fillRect(0, 0, 900, 440);
  c.save();
  c.beginPath();
  c.rect(0, 0, 900, 440);
  c.clip();
  c.fillStyle = '#fff7af0d';
  for (let x = -400; x < 1000; x += 100) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + 50, 0);
    c.lineTo(x + 390, 440);
    c.lineTo(x + 340, 440);
    c.fill();
  }
  // A woven crescent in the turf. It sits well below every playable element.
  c.save();
  c.translate(450, 220);
  c.rotate(-0.42);
  c.beginPath();
  c.arc(0, 0, 124, -1.1, 1.1, true);
  c.bezierCurveTo(-92, 75, -92, -75, 56, -111);
  c.fillStyle = '#beffe516';
  c.fill();
  star(44, 0, 55, '#fff9d61c');
  star(91, -62, 16, '#fff9d620');
  for (const r of [148, 154]) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.lineWidth = 2;
    c.strokeStyle = '#b1ffe821';
    c.stroke();
  }
  c.restore();
  for (let i = 0; i < 66; i++) {
    const x = 20 + ((i * 119) % 860),
      y = 16 + ((i * 83) % 408);
    if (i % 4 === 0) star(x, y, 4 + (i % 5), '#c5fff543');
    else disc(x, y, 1.7, '#fffde04d');
  }
  c.strokeStyle = '#01183550';
  c.lineWidth = 20;
  c.strokeRect(0, 0, 900, 440);
  c.strokeStyle = '#c1ffe752';
  c.lineWidth = 2;
  c.strokeRect(12, 12, 876, 416);
  c.restore();
  // The small lamps sit on the rail, outside the legal ball path.
  for (const y of [-12, 451])
    for (let x = 24; x < 900; x += 36) {
      disc(x, y, 4, '#762e56');
      disc(x, y - 1, 2.8, x % 72 === 24 ? white : gold);
    }
  for (const x of [-11, 911]) for (let y = 24; y < 440; y += 36) disc(x, y, 2.6, white);
  for (const p of g.bridges ?? []) {
    box(p.x - 58, 0, 116, 440, 0, '#154480');
    for (let j = 0; j < 440; j += 25)
      for (let i = -40; i <= 40; i += 40)
        box(p.x + i - 12 + 5 * Math.sin(clock * 2 + j + i), j, 24, 4, 2, '#69dcff99');
    box(p.x - 67, p.y - 70, 134, 140, 4, ink);
    for (let i = -60; i <= 60; i += 20) box(p.x + i - 9, p.y - 67, 18, 134, 4, '#df9464');
    for (const edge of [-1, 1]) {
      line(c, p.x - 64, p.y + edge * 64, p.x + 64, p.y + edge * 64, gold, 4);
      for (const x of [p.x - 58, p.x + 58]) {
        disc(x, p.y + edge * 64, 8, ink);
        disc(x, p.y + edge * 64, 5, gold);
      }
    }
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
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5;
        disc(p.x + r * 0.78 * Math.cos(a), y + r * 0.78 * Math.sin(a), 2.4, white);
      }
      disc(p.x, y, r * 0.6 + 3 * Math.sin(5 * clock), ink);
      star(p.x, y, r * 0.43, gold);
    } else if (p.travel) {
      jewel(c, p.x, y, r - 10, white, '#91effa', '#7764c7');
      for (const dir of [-1, 1]) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(p.x - 18, y + dir * 12);
        c.lineTo(p.x, y + dir * 34);
        c.lineTo(p.x + 18, y + dir * 12);
        c.fill();
      }
    } else if (r > 80) {
      disc(p.x, y, r - 9, '#923e68');
      shell(c, p.x, y + 57, r * 1.28, '#ffa89e');
      jewel(c, p.x, y + 41, r * 0.246, white, '#f8eee5', '#aa70b1');
    } else {
      jewel(c, p.x, y, r - 6, white, '#ffe08c', '#c56c4c');
    }
  }
  g.portals?.forEach(({ entry, exit, velocity, colour }, i) => {
    for (const p of [entry, exit]) {
      c.save();
      c.translate(p.x, p.y);
      halo(c, 0, 0, 53, colour + '99');
      disc(0, 0, 38, ink);
      disc(0, 0, 35, colour);
      disc(0, 0, 30, ink);
      if (p === entry) {
        for (let j = 0; j < 3; j++) {
          c.strokeStyle = colour;
          c.lineWidth = 4;
          c.beginPath();
          const a = clock * 2 + (j * Math.PI * 2) / 3;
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
  disc(x, y + 3, 30, '#09153480');
  disc(x, y, 27, white);
  disc(x, y, 23, ink);
  disc(x, y, 19, '#050d28');
  box(x - 5, y - 85, 10, 85, 4, ink);
  box(x - 3, y - 85, 6, 83, 3, white);
  const wave = 3 * Math.sin(clock * 2.4);
  c.fillStyle = gradient(c, y - 92, 44, '#ffa095', '#fc4476', '#b12460');
  c.beginPath();
  c.moveTo(x, y - 92);
  c.bezierCurveTo(x + 26, y - 105 + wave, x + 39, y - 68, x + 66, y - 80 + wave);
  c.lineTo(x + 45, y - 59 + wave);
  c.bezierCurveTo(x + 25, y - 59 + wave, x + 28, y - 65, x, y - 49);
  c.closePath();
  c.fill();
  c.strokeStyle = white;
  c.lineWidth = 2;
  c.stroke();
  star(x + 17, y - 74, 11, white);
  disc(x, y - 93, 6, gold);
  disc(x - 1, y - 95, 3, white);
  if (aim) {
    const ghost = { ...b, vx: aim.x, vy: aim.y };
    for (let i = 0; i < 96; i++) {
      const event = advance(g, ghost, t + i * tick, b);
      if (i % 6 === 0) {
        disc(ghost.x, ghost.y, 6.5 - i / 35, '#102445b0');
        disc(ghost.x, ghost.y, 5 - i / 35, white);
      }
      if (event !== 'roll') break;
    }
  }
  if (won) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8 + clock;
      star(x + Math.cos(a) * (55 + (i % 2) * 28), y + Math.sin(a) * (55 + (i % 2) * 28), 9, gold);
    }
  } else {
    disc(b.x, b.y + 4, 13, '#10354788');
    disc(b.x, b.y, 13, ink);
    jewel(c, b.x, b.y, 11, white, '#ffffff', '#b4cae8');
  }
}
