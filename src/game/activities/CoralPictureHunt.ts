export const PICTURE_RECORD = 'minigame:coral-picture-hunt';
export const PICTURES = [
  'A quiet morning',
  'The kite picnic',
  'Rock pool rescue',
  'Pirate pudding party',
  'The great duck race',
  'Sunset surf school',
  'Moonlight market',
  'Disco dinosaurs',
  'Visitors from space',
  'The midnight beach festival',
];
export const COLS = 14,
  ROWS = 5,
  CELL = 80;
const themes = [
  ['🦀', '🐚', '⭐', '🪣', '🐟', '🌴', '🐢', '🐬'],
  ['🪁', '🎈', '🍩', '🧺', '🦋', '🍉', '🥪', '🧁'],
  ['🐙', '🪸', '🐡', '🐠', '🐋', '🦞', '🐌', '🐸'],
  ['🏴‍☠️', '🍮', '👑', '🦜', '💎', '🗝️', '🍰', '⚓'],
  ['🦆', '🐥', '🏆', '🛟', '🐸', '🥇', '🚤', '🏁'],
  ['🏄', '🕶️', '🐬', '🦈', '🍍', '🩴', '🥥', '🤿'],
  ['🌙', '🏮', '🧸', '🍭', '🍧', '🪭', '🦉', '🍒'],
  ['🦕', '🦖', '🎸', '🪩', '🕺', '🎧', '🥁', '🎷'],
  ['👨‍🚀', '👽', '🚀', '🪐', '🤖', '🛰️', '👾', '☄️'],
  ['🦄', '🪩', '🧜‍♀️', '🎭', '🐉', '🎨', '🎠', '🎺'],
];
const extras = [
  '⛵',
  '🛶',
  '🦩',
  '🦭',
  '🐳',
  '🐡',
  '🐟',
  '🐠',
  '🐢',
  '🐬',
  '🦀',
  '🦑',
  '🦞',
  '🐚',
  '🦐',
  '🐋',
  '🐙',
  '🪸',
  '🦆',
  '🌊',
  '🐧',
  '🐊',
  '🏊',
  '🦈',
  '🚣',
  '🏄',
  '🦦',
  '🦢',
  '🐓',
  '🐤',
  '🍦',
  '🍨',
  '🍹',
  '🎂',
  '🥤',
  '🍓',
  '🧁',
  '🍕',
  '🍪',
  '🐕',
  '🐈',
  '🐩',
  '🐇',
  '🦊',
  '🐻',
  '🧚',
  '🐲',
  '🐴',
  '🦖',
  '🦕',
  '🎪',
  '🎢',
  '🎟️',
  '🎊',
  '🎤',
  '🎻',
  '🎹',
  '🎵',
  '🪗',
  '🪅',
  '🎈',
  '🛸',
  '🚁',
  '🛩️',
  '🌟',
  '✨',
  '🦄',
  '🎡',
  '🪁',
];
export interface PictureItem {
  cell: number;
  icon: string;
  target: number;
  dx: number;
  dy: number;
  size: number;
}
export function makePicture(level: number, random = Math.random) {
  const pick = (length: number) => Math.floor(random() * length);
  const shuffle = <T>(values: T[]) => {
    for (let i = values.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
  };
  const targets = shuffle([...themes[level]]).slice(0, 4 + Math.floor(level / 2));
  const cells = shuffle(Array.from({ length: COLS * ROWS }, (_, i) => i));
  const items: PictureItem[] = [];
  // Keep a clear touch area around every object, even at the festival.
  const sky = ['🦋', '🦜', '🪁', '🎈', '🛩️', '🦉', '☁️', '🌟', '🦅', '🪂', '🚁'];
  const shore = ['🐚', '⭐', '🪣', '🌴', '🧺', '🍉', '🍩', '🧁', '🥪', '🍮', '🍰', '🗝️', '🩴', '🏮'];
  const crowd = shuffle([...themes[level], ...extras]).filter((icon) => !targets.includes(icon));
  for (let i = 0; i < 16 + level * 6; i++) {
    const target = i < targets.length ? i : -1;
    const wanted = targets[i];
    const preferred =
      target < 0
        ? -1
        : cells.findIndex((cell) =>
            sky.includes(wanted)
              ? cell < COLS
              : shore.includes(wanted)
                ? cell >= COLS * 2
                : cell >= COLS,
          );
    const cell = cells.splice(Math.max(0, preferred), 1)[0];
    const pool =
      level >= 7
        ? crowd
        : cell < COLS
          ? sky.filter((icon) => !targets.includes(icon))
          : cell < 2 * COLS
            ? extras.slice(0, 28).filter((icon) => !targets.includes(icon))
            : crowd;
    const icon = wanted ?? pool[pick(pool.length)];
    const size = 54 - level * 2 + pick(9);
    const shift = Math.floor((76 - size) / 2);
    items.push({
      cell,
      icon,
      target,
      dx: pick(shift * 2 + 1) - shift,
      dy: pick(shift * 2 + 1) - shift,
      size,
    });
  }
  return { items, targets, level };
}
export type Picture = ReturnType<typeof makePicture>;

export function paintPicture(
  ctx: CanvasRenderingContext2D,
  picture: Picture,
  found: Set<number>,
  focus: number,
) {
  const { level, items } = picture;
  const width = COLS * CELL,
    height = ROWS * CELL;
  const night = level >= 6;
  const disc = (x: number, y: number, w: number, h: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const polygon = (colour: string, ...points: number[]) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fill();
  };
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 32);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, 116);
  sky.addColorStop(0, night ? '#3a2868' : level >= 4 ? '#f68299' : '#66c9fa');
  sky.addColorStop(1, night ? '#ca8ac9' : '#fff1be');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  const sun = 972 - level * 85;
  disc(sun, 63, 55, 55, '#fff4bf55');
  disc(sun, 63, 37, 37, '#fff3b2');
  for (let i = 0; i < 11; i++) {
    const x = (i * 331 + level * 43) % width,
      y = 12 + ((i * 23) % 66);
    if (night) {
      disc(x, y, 2, 6, '#fffbc7');
      disc(x, y, 6, 2, '#fffbc7');
    } else {
      disc(x, y, 45, 8, '#ffffffa8');
      disc(x + 8, y - 6, 23, 13, '#ffffff9a');
    }
    disc(i * 136, 114, 88, 20 + ((i * 19) % 48), night ? '#664d92' : '#71c5b6');
  }
  const shore = (x: number) => 201 + 20 * Math.sin((x + level * 44) / 103) + 7 * Math.sin(x / 38);
  for (const [i, colour] of [
    night ? '#42428b' : '#249ec9',
    night ? '#536cb3' : '#42cacc',
    night ? '#7cadd4' : '#93e7d6',
    '#fff9e4',
    night ? '#eeb5b2' : '#ffd995',
    night ? '#ffceab' : '#ffe5ac',
  ].entries()) {
    ctx.beginPath();
    ctx.fillStyle = colour;
    for (let x = 0; x <= width; x += 4)
      ctx.lineTo(x, i === 0 ? 107 : shore(x) + [-90, -43, -18, -7, 0, 19][i]);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.fill();
  }
  for (let i = 0; i < 193; i++) {
    const x = (i * 307) % width,
      y = 112 + ((i * 71) % 290);
    disc(x, y, y < shore(x) ? 10 : 3, 1.6, y < shore(x) ? '#ffffff85' : '#d984574f');
  }
  // A different skyline for each story. Only the foreground contains finds.
  const line = (
    colour: string,
    weight: number,
    x: number,
    y: number,
    endX: number,
    endY: number,
  ) => {
    ctx.beginPath();
    ctx.strokeStyle = colour;
    ctx.lineWidth = weight;
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  };
  if (level === 3 || level === 5) {
    const x = level === 3 ? 360 : 895;
    disc(x, 156, 117, 9, '#23587860');
    polygon('#734568', x - 119, 114, x + 113, 114, x + 78, 153, x - 82, 153);
    line('#ffbf63', 8, x - 114, 120, x + 105, 120);
    for (let i = -3; i <= 3; i++) disc(x + i * 24, 137, 6, 6, '#ffe8a5');
    for (const mast of [x - 53, x + 30]) {
      line('#683d57', 6, mast, 14, mast, 115);
      polygon('#ffefa8', mast - 5, 23, mast - 67, 104, mast - 5, 104);
      polygon('#ed6871', mast + 5, 28, mast + 5, 104, mast + 66, 104);
      polygon('#603c70', mast, 14, mast + 44, 21, mast, 29);
    }
  }
  if (level === 1 || level === 4 || level === 6 || level === 9) {
    const x = [0, 904, 0, 0, 237, 0, 550, 0, 0, 825][level];
    for (const side of [-1, 1]) line('#954f86', 10, x, 91, x + side * 50, 182);
    disc(x, 91, 82, 82, '#933f8455');
    ctx.beginPath();
    ctx.arc(x, 91, 78, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffcb67';
    ctx.lineWidth = 6;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const tx = x + 78 * Math.cos((i * Math.PI) / 6),
        ty = 91 + 78 * Math.sin((i * Math.PI) / 6);
      line('#fff2c0', 3, x, 91, tx, ty);
      disc(tx, ty, 12, 12, ['#e46290', '#6955ac', '#42bfc5'][i % 3]);
      disc(tx, ty - 3, 8, 6, '#fff5bd');
    }
    disc(x, 91, 16, 16, '#ffb956');
    disc(x, 91, 10, 10, '#fff6bd');
  }
  if (level === 7 || level === 8 || level === 9) {
    for (const x of [170, 570, 990]) {
      const y = 35 + (x % 70);
      if (level === 8) {
        polygon('#adffe655', x - 36, y, x + 36, y, x + 100, 235, x - 100, 235);
        disc(x, y, 45, 34, '#83ffd9');
        disc(x, y, 84, 21, '#59458d');
        disc(x, y - 6, 82, 15, '#b48af5');
        for (let i = -2; i <= 2; i++) disc(x + i * 27, y, 6, 6, '#fffb9d');
      } else {
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI) / 12,
            r = i % 2 ? 38 : 68;
          line(
            i % 2 ? '#ffbeeb' : '#fff9a2',
            3,
            x + Math.cos(a) * 15,
            y + Math.sin(a) * 15,
            x + Math.cos(a) * r,
            y + Math.sin(a) * r,
          );
          disc(x + Math.cos(a) * (r + 8), y + Math.sin(a) * (r + 8), 3, 3, '#fff6dd');
        }
      }
    }
  }
  if (level === 2 || level === 4) {
    for (const x of [155, 550, 911]) {
      disc(x, 302, 137, 59, '#fff9dd');
      disc(x, 302, 129, 54, '#66c4b9');
      disc(x, 299, 119, 43, '#80e1d1');
      for (let i = 0; i < 15; i++)
        disc(
          x + 126 * Math.cos(i * 0.42),
          302 + 52 * Math.sin(i * 0.42),
          15 + (i % 7),
          10 + (i % 4),
          i % 2 ? '#887694' : '#bba2ab',
        );
    }
  }
  // Painted beach huts, striped parasols and a string of lights across the bay.
  for (let i = 0; i < (level === 2 ? 1 : 3 + level); i++) {
    const x = (i * 317 + level * 79 + 60) % width,
      y = 250 + ((i * 59) % 139);
    const colour = ['#ed6b79', '#8360be', '#39aeae', '#f3974e'][i % 4];
    disc(x + 6, y + 10, 53, 10, '#b15c552c');
    if (i % 3 === 1) {
      ctx.fillStyle = colour;
      ctx.fillRect(x - 41, y - 48, 82, 60);
      for (let j = -36; j < 40; j += 14) {
        ctx.fillStyle = '#fff5e744';
        ctx.fillRect(x + j, y - 48, 6, 60);
      }
      polygon('#fff8e1', x - 53, y - 46, x, y - 85, x + 53, y - 46);
      polygon(colour, x - 39, y - 50, x, y - 78, x + 39, y - 50);
      ctx.fillStyle = '#604778';
      ctx.fillRect(x - 13, y - 30, 26, 42);
      disc(x, y - 62, 7, 7, '#fff9db');
    } else {
      ctx.fillStyle = '#ac7156';
      ctx.fillRect(x - 3, y - 62, 6, 70);
      disc(x, y - 53, 51, 25, colour);
      for (const side of [-1, 1])
        polygon('#fff2d6', x, y - 77, x + side * 16, y - 29, x + side * 36, y - 36);
      disc(x, y - 78, 5, 5, '#ffda61');
    }
  }
  if (level >= 3)
    for (let x = 0; x < width; x += 4) {
      const y = 11 + 30 * Math.abs(Math.sin((x + level * 31) / 118));
      disc(x, y, 3, 2, '#664673');
      if (x % 32 === 0) {
        disc(x, y + 7, 10, 12, '#fffdc655');
        disc(x, y + 7, 5, 7, ['#fff4a2', '#ffaed7', '#a4ffed'][(x / 32) % 3]);
      }
    }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const item of items) {
    const x = (item.cell % COLS) * CELL + 40 + item.dx,
      y = Math.floor(item.cell / COLS) * CELL + 40 + item.dy;
    disc(x, y + item.size * 0.39, item.size * 0.48, 6, '#34245135');
    ctx.font = item.size + 'px system-ui, sans-serif';
    ctx.fillStyle = '#422757';
    ctx.fillText(item.icon, x, y, 68);
    if (found.has(item.target)) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x, y, 31, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#197358';
      ctx.lineWidth = 4;
      ctx.stroke();
      disc(x + 21, y + 20, 13, 13, '#197358');
      ctx.font = 'bold 18px system-ui';
      ctx.fillStyle = 'white';
      ctx.fillText('✓', x + 21, y + 20);
    }
  }
  if (focus >= 0) {
    ctx.beginPath();
    ctx.roundRect((focus % COLS) * CELL + 4, Math.floor(focus / COLS) * CELL + 4, 72, 72, 18);
    ctx.strokeStyle = '#543480';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = '#fff7ab';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}
