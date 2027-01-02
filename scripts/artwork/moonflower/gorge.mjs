// Interpolate the two banks together so no stroke closes the mouth of the stream.
function bank(rim, course, width) {
  const points = course.points;
  function edge(side) {
    return points.slice(1).map(({ x, y }, i) => {
      const a = points[i],
        z = points[Math.min(i + 2, points.length - 1)],
        dx = z.x - a.x,
        dy = z.y - a.y;
      const r = (side * width * 0.5) / Math.hypot(dx, dy);
      return { x: x + dy * r, y: y - dx * r };
    });
  }
  const lip = rim.findIndex((p) => p.y === points[0].y);
  if (lip < 0 || rim[lip + 1].y !== points[0].y) throw Error('Missing Meadow outlet');
  const outline = [
    ...edge(1).reverse(),
    ...rim.slice(0, lip + 1).reverse(),
    ...rim.slice(lip + 1).reverse(),
    ...edge(-1),
  ];
  const shape = new Path2D();
  const start = outline[0];
  shape.moveTo(start.x, start.y);
  for (let i = 1; i < outline.length - 1; i++) {
    const a = outline[i],
      z = outline[i + 1];
    shape.quadraticCurveTo(a.x, a.y, (a.x + z.x) / 2, (a.y + z.y) / 2);
  }
  shape.lineTo(outline.at(-1).x, outline.at(-1).y);
  return shape;
}
function basin(b, { pool, outletStream: course }) {
  const { c, glow, grad, oval, line, rand, star } = b;
  c.scale(0.5, 0.5);
  c.translate(-2600, -880);
  const shore = bank(pool.shoreline, course, course.outerWidth);
  const deep = bank(pool.deepZone, course, course.deepWidth);
  function rim(shape, color, w) {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke(shape);
  }
  rim(shore, '#29473b42', 26);
  rim(shore, '#2f504d', 15);
  rim(shore, '#b7bb80', 10);
  rim(shore, '#726e50', 5);
  c.fillStyle = grad(900, 2100, '#48c1c8', '#8cead7', '#44c6d0', '#80f5e1');
  c.fill(shore);
  b.clip(shore, () => {
    rim(shore, '#1e737e77', 21);
    rim(shore, '#e8ffd3cc', 6);
    rim(deep, '#35aab855', 44);
    rim(deep, '#2f91bb80', 17);
    c.fillStyle = grad(970, 2090, '#255588', '#268ccc', '#2b97bd', '#276bae');
    c.fill(deep);
    glow(2950, 1125, 295, '#bbfff94c', 0.56);
    for (let i = 0; i < 490; i++) {
      const x = 2640 + rand() * 730,
        y = 920 + rand() * 590;
      if (i % 4 === 0) line(`M${x} ${y}q9 3 15 0t14 0`, '#c2ffff68', 2);
      else if (i % 11 === 0) star(x, y, 6 + rand() * 6, '#fff7cd');
      else oval(x, y, 2 + rand() * 5, 1 + rand() * 2, '#cffdfb75');
    }
    for (let i = 0; i < 190; i++) {
      const y = 1450 + rand() * 660,
        x = 3070 + (rand() - 0.5) * 200;
      if (i % 6 === 0) star(x, y, 6, '#efffff');
      else oval(x, y, 2, rand() * 6 + 1, '#c8fffd74');
    }
  });
  for (let i = 0; i < 950; i++) {
    const x = 2640 + rand() * 730,
      y = 920 + rand() * 1200;
    c.lineWidth = 13;
    if (c.isPointInStroke(shore, x - 2600, y - 880))
      oval(
        x,
        y,
        rand() * 8 + 4,
        rand() * 4 + 4,
        grad(y - 4, y + 6, '#ffefb9', '#639b88'),
        '#305b55',
        2,
      );
  }
}
const ink = '#293b57';
const contours = {
  cluster: 'M6 86L10 45L40 38L56 14L103 8L136 45L140 81L89 103L38 97Z',
  slab: 'M4 76L30 22L96 12L135 27L140 72L112 98L36 100Z',
  spire: 'M8 91L25 37L47 11L107 7L137 47L133 88L83 103Z',
  wedge: 'M5 77L39 22L99 6L138 41L128 88L84 102L31 94Z',
  round: 'M5 63Q6 7 79 8Q138 11 138 68Q136 98 79 102Q7 103 5 63Z',
  lopsided: 'M6 81L14 27L53 6L108 27L136 50L125 92L68 104Z',
};
function rock(b, kind) {
  const { path, grad, oval, clip, rand, bloom } = b;
  oval(72, 87, 70, 21, '#18415465');
  const p = path(contours[kind], grad(8, 104, '#acc9bc', '#547788', '#263d57'), ink, 3);
  clip(p, () => {
    path('M0 0H144L130 21L78 46L34 39L0 56Z', '#a0bdb0');
    path('M77 45L133 21L117 71L89 94Z', '#22365470');
    path('M0 57L34 40L54 42L26 79Z', '#7ca0aa');
    path('M75 45L34 41L30 70L41 84Z', '#3747665c');
    b.line('M3 55L34 39L77 45L114 29', '#e2edd482', 2);
    for (let i = 0; i < 28; i++)
      oval(8 + rand() * 120, 20 + rand() * 65, rand() * 5 + 1, 1, '#c7f7ec48');
  });
  for (let i = 0; i < 9; i++) {
    const x = 36 + i * 7,
      y = 20 + 6 * Math.cos(i * 0.44);
    oval(x, y, 7, 5, '#609579', ink, 1.4);
    b.leaf(x, y, 10, i * 0.23 - 0.84);
    if (i % 3 === 0) bloom(x, y - 4, 5, i % 2 ? '#ffc4ee' : '#ffec9c');
  }
}
function quartz(b) {
  b.glow(56, 55, 55, '#86eeffad');
  b.oval(56, 96, 53, 14, '#17425780');
  for (const [x, y, s, a] of [
    [29, 95, 0.66, -0.36],
    [82, 95, 0.74, 0.31],
    [55, 102, 1, 0],
  ]) {
    b.at(
      x,
      y,
      () => {
        b.path(
          'M-19 -8L-18 -57L0 -96L18 -58L17 -5L1 0Z',
          b.grad(-96, 0, '#effffa', '#67edff', '#7075ed'),
          ink,
          3,
        );
        b.path('M-17 -57L0 -96L2 -47Z', '#ffffffd8');
        b.path('M2 -47L18 -58L16 -6L2 -1Z', '#4842a99f');
        b.line('M0 -95L2 -47L1 -2M-18 -57L2 -47L17 -58', '#e9ffffbb', 2);
        b.star(-5, -59, 11, 'white');
      },
      a,
      s,
    );
  }
}
function stepping(b) {
  b.oval(61, 50, 59, 22, '#2048698c');
  b.path(
    'M4 34L26 17L81 9L117 25L112 53L91 64L31 63L9 51Z',
    b.grad(12, 65, '#a8b89f', '#4c6878'),
    ink,
    3,
  );
  b.path(
    'M5 31Q18 5 61 6Q109 6 117 28Q105 50 54 49Q16 48 5 31Z',
    b.grad(7, 48, '#f6f5d1', '#8cafaa'),
    '#396576',
    3,
  );
  b.line('M21 22Q36 9 71 12', '#fffce7', 3);
  for (let i = 0; i < 5; i++) b.oval(34 + i * 11, 36 - i, 3, 2, '#537f786d');
  b.leaf(92, 24, 14, 0.76);
  b.leaf(92, 24, 13, -0.5);
}
function foam(b) {
  b.glow(96, 36, 96, '#c1faffb7', 0.34);
  for (let i = 0; i < 84; i++) {
    const r = 2 + b.rand() * 10;
    b.oval(
      14 + b.rand() * 164,
      17 + b.rand() * 38,
      r,
      r * 0.72,
      b.grad(10, 57, '#ffffffed', '#b9f7ff82'),
      '#edffff66',
      1,
    );
  }
}
export function gorgePlates(area) {
  return [
    ['basin', 406, 628, (b) => basin(b, area)],
    ...Object.keys(contours).map((k) => ['crag-' + k, 144, 110, (b) => rock(b, k)]),
    ['quartz', 112, 116, quartz],
    ['stepping', 122, 74, stepping],
    [
      'fall',
      58,
      336,
      (b) => {
        b.box(
          2,
          3,
          54,
          330,
          17,
          b.across(2, 56, '#e0fbff', '#66deef', '#259acb', '#83edec', '#efffff'),
        );
        for (let i = 0; i < 15; i++) {
          const x = 5 + b.rand() * 47;
          b.line(`M${x} 12q-4 144 1 310`, i % 2 ? '#e7ffff89' : '#186e9c47', 1 + b.rand() * 3);
        }
        b.glow(28, 292, 28, '#ffffffcc', 1.6);
      },
    ],
    [
      'spray-light',
      56,
      392,
      (b) => {
        for (let n = 0; n < 6; n++)
          for (let i = 0; i < 5; i++) {
            const x = 5 + i * 11,
              y = n * 72 + 8 + ((i * 43) % 63);
            b.oval(x, y, 1.4, 8 + (i % 2) * 5, '#efffffc9');
            b.oval(x, y + 16, 1.5, 2.4, '#f9ffffba');
          }
      },
    ],
    ['foam', 192, 72, foam],
    [
      'wet-light',
      144,
      64,
      (b) => {
        for (let i = 0; i < 14; i++) {
          const x = 7 + b.rand() * 115,
            y = 7 + b.rand() * 45;
          b.line(`M${x} ${y}q7 3 15 0`, '#c2fffca9', 2);
          if (i % 4 === 0) b.star(x, y, 6, '#fffbd7');
        }
      },
    ],
    [
      'recess',
      192,
      302,
      (b) => {
        b.oval(
          96,
          151,
          91,
          148,
          b.grad(3, 299, '#283750', '#0d2c4e', '#276482', '#70d7ce'),
          '#326079',
          6,
        );
        b.glow(90, 206, 79, '#95fffc9a', 0.84);
        for (let i = 0; i < 12; i++)
          b.star(42 + b.rand() * 105, 96 + b.rand() * 134, b.rand() * 6 + 2, b.cream);
      },
    ],
  ];
}
