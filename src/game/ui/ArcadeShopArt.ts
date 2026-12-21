import {
  type Brush,
  box,
  dot,
  gradient,
  halo,
  jewel,
  line,
  star,
  tau,
} from '../activities/ArcadeArt';
import { reelSymbol } from '../activities/CabinetArt';
const cream = '#fff4cf',
  ink = '#35204c',
  gold = '#ffce75';

export function treat(c: Brush, code: string) {
  c.translate(64, 64);
  c.lineJoin = 'round';
  const i = Number(code[1]) - 1;
  const tint = ['#52dafa', '#ff82b1', '#92e972', '#ff9149', '#88e9c6', '#9277ff'][i];
  halo(c, 0, 0, 63, tint + '88');
  if (code[0] === '1') {
    const slush = i > 3;
    if (slush) {
      line(c, 0, -20, 17, -54, cream, 7);
      line(c, 0, -20, 17, -54, '#ff6681', 3);
      dot(c, 0, -16, 32, cream);
      dot(c, 0, -16, 28, tint);
    } else {
      box(c, -16, -44, 32, 37, 7, tint, cream, 4);
      box(c, -20, -48, 40, 12, 5, gold, cream, 3);
    }
    box(
      c,
      -30,
      -26,
      60,
      76,
      slush ? 12 : 21,
      gradient(c, -26, 76, '#fff9db', tint, tint, ink),
      cream,
      4,
    );
    box(c, -30, -9, 60, 42, 9, '#382556c9');
    dot(c, 0, 12, 17, tint);
    if (i === 2) {
      dot(c, -5, 12, 10, '#ef5966');
      dot(c, 5, 12, 10, '#ef5966');
      line(c, 0, 5, 7, -3, cream, 4);
    } else if (i === 3 || i === 1) {
      for (let k = 0; k < 6; k++)
        line(c, 0, 12, 15 * Math.cos((k * tau) / 6), 12 + 15 * Math.sin((k * tau) / 6), cream, 2);
    } else star(c, 0, 12, 15, cream, 5);
    box(c, -21, -20, 7, 26, 4, '#ffffffa0');
  } else if (i === 0) {
    for (const [x, y, r] of [
      [-26, 2, 24],
      [22, 1, 27],
      [-4, -10, 28],
      [0, 15, 24],
    ])
      dot(c, x, y, r, '#bb673a');
    for (const [x, y, r] of [
      [-26, 0, 20],
      [22, 0, 23],
      [-4, -13, 24],
      [0, 12, 20],
    ])
      dot(c, x, y, r, cream);
    for (const x of [-12, 12]) dot(c, x, 2, 4, ink);
  } else if (i === 1) {
    jewel(c, 0, 5, 43, cream, '#ffb550', '#a14a3d');
    for (const x of [-24, -6, 12]) line(c, x, -18, x + 12, -4, cream, 6);
    for (const x of [-9, 9]) jewel(c, x, -30, 13, cream, '#eb5089', '#9e2159');
  } else if (i === 2) {
    star(c, 0, 3, 56, '#ad5a3a', 5);
    star(c, 0, 0, 53, gold, 5);
    star(c, 0, 0, 40, cream, 5);
    star(c, 0, 0, 19, '#ff7877', 5);
  } else if (i === 4) {
    box(c, -31, 0, 62, 44, 9, '#af77eb', cream, 4);
    for (let j = -2; j < 3; j++) line(c, j * 11, 6, j * 9, 40, '#693f9d', 4);
    for (let j = 0; j < 3; j++)
      box(
        c,
        -42 + j * 10,
        -9 - j * 14,
        84 - j * 20,
        23,
        12,
        gradient(c, -12 - j * 14, 26, cream, '#ff9ac3'),
      );
    jewel(c, 0, -40, 12, cream, '#f2356b', '#981655');
  } else {
    c.lineWidth = 34;
    c.strokeStyle = '#bc5c38';
    c.beginPath();
    c.arc(0, 5, 31, 0, tau);
    c.stroke();
    c.strokeStyle = i === 5 ? '#ff8fbb' : gold;
    c.beginPath();
    c.arc(0, 0, 31, 0, tau);
    c.stroke();
    c.lineWidth = 25;
    c.strokeStyle = i === 5 ? '#fc72ae' : cream;
    c.stroke();
    c.lineCap = 'round';
    for (let j = 0; j < 22; j++) {
      const a = (j * tau) / 22,
        d = j % 2 ? 36 : 25,
        x = Math.sin(a) * d,
        y = Math.cos(a) * d;
      line(
        c,
        x - 2,
        y - 2,
        x + 2,
        y + 2,
        (i === 5 ? [cream, '#68ffe6', gold, '#9d77ed'] : [gold, '#fad097'])[j % (i === 5 ? 4 : 2)],
        4,
      );
    }
  }
  star(c, 35, -31, 10, 'white');
}

// One enamel motif for each of Starling's fifteen themes. The label supplies the item style.
export function keepsake(c: Brush, name: string) {
  const theme = name.split(' ').slice(0, 2).join(' ');
  if (theme === 'Pier Lantern' || theme === 'Moon Shell') {
    reelSymbol(c, theme === 'Pier Lantern' ? 3 : 2);
    return;
  }
  c.translate(64, 64);
  const paint: Record<string, string> = {
    'Sea Pony': '#cab0ff',
    'Cloud Fox': '#ffaf76',
    'Glow Jelly': '#e79dfb',
    'Golden Seahorse': gold,
    'Rainbow Ray': '#6cdfed',
    'Coral Cat': '#ff9789',
    'Star Dolphin': '#7faafc',
    'Cove Crab': '#ff6b74',
    'Tide Turtle': '#8cedaa',
    'Pearl Otter': '#dc9d76',
    'Dusk Moth': '#b9a3ff',
    'Comet Gull': '#e3f8ff',
    'Sand Dragon': '#f2bd76',
  };
  const col = paint[theme] ?? gold;
  halo(c, 0, 0, 64, col + '88');
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const gem = (x: number, y: number, r: number) => jewel(c, x, y, r, cream, col, '#733b85');
  const triangle = (x: number, tip: number, y: number) => {
    c.beginPath();
    c.moveTo(x - 16, y);
    c.lineTo(x * 1.33, tip);
    c.lineTo(x + 16, y);
    c.closePath();
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = cream;
    c.lineWidth = 3;
    c.stroke();
  };
  if (theme === 'Tide Turtle') {
    for (const x of [-25, 25]) for (const y of [-21, 26]) gem(x, y, 12);
    gem(0, -33, 18);
    dot(c, 0, 4, 35, cream);
    dot(c, 0, 4, 30, '#257f73');
    for (let j = 0; j < 6; j++)
      dot(c, 20 * Math.cos((j * tau) / 6), 4 + 20 * Math.sin((j * tau) / 6), 8, col);
    star(c, 0, 4, 13, cream, 5);
    for (const x of [-7, 7]) dot(c, x, -34, 3, ink);
    return;
  }
  if (theme === 'Glow Jelly')
    for (let j = -2; j <= 2; j++) {
      c.beginPath();
      c.moveTo(j * 13, 4);
      c.bezierCurveTo(j * 13 + 17, 27, j * 13 - 17, 28, j * 13, 47 - Math.abs(j) * 5);
      c.strokeStyle = col;
      c.lineWidth = 6;
      c.stroke();
    }
  if (theme === 'Cove Crab' || theme === 'Pearl Otter')
    for (const x of [-1, 1]) {
      const crab = theme === 'Cove Crab';
      if (crab) line(c, x * 22, 10, x * 47, -17, col, 7);
      gem(x * (crab ? 46 : 29), -19, 14);
    }
  if (['Cloud Fox', 'Coral Cat', 'Sea Pony', 'Sand Dragon'].includes(theme)) {
    for (const x of [-23, 23]) triangle(x, -41, -8);
    if (theme === 'Sea Pony') triangle(0, -56, -16);
    if (theme === 'Sand Dragon') for (const x of [-13, 13]) triangle(x, -51, -18);
  }
  if (['Dusk Moth', 'Rainbow Ray', 'Comet Gull', 'Star Dolphin'].includes(theme)) {
    for (const x of [-1, 1]) {
      c.save();
      c.scale(x, 1);
      c.rotate(0.52);
      box(c, 4, -46, 37, 46, 16, col, cream, 3);
      if (theme === 'Dusk Moth') {
        gem(34, 8, 17);
        star(c, 22, -24, 14, ink, 5);
      }
      c.restore();
    }
  }
  if (theme === 'Golden Seahorse') {
    gem(3, 31, 18);
    dot(c, 5, 31, 7, ink);
    gem(-33, 0, 11);
    triangle(11, -51, -24);
  }
  const y = ['Golden Seahorse', 'Glow Jelly'].includes(theme) ? -10 : 6;
  const r = theme === 'Dusk Moth' ? 23 : 34;
  dot(c, 0, y, r + 3, cream);
  gem(0, y, r);
  if (theme === 'Comet Gull') triangle(0, 31, 13);
  else if (theme === 'Sea Pony' || theme === 'Pearl Otter') dot(c, 0, y + 14, 12, cream);
  if (theme === 'Rainbow Ray')
    for (let j = 0; j < 3; j++)
      line(c, -14, y - 19 + j * 4, 14, y - 19 + j * 4, ['#ff9abc', gold, '#fff5c2'][j], 4);
  for (const x of [-12, 12]) {
    dot(c, x, y, 5, ink);
    dot(c, x - 1, y - 1, 1.8, 'white');
    dot(c, x * 1.45, y + 7, 3, '#ff83a1');
  }
  dot(c, 0, y + 7, 3, ink);
  star(c, 35, -31, 10, cream);
}
