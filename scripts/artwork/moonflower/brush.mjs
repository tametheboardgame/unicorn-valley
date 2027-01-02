// All dimensions are in authored world pixels, with a separate stable seed per frame.
export function brush(c, key) {
  let seed = [...key].reduce((s, l) => Math.imul(s, 31) + l.charCodeAt(0), 3879);
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const tau = Math.PI * 2;
  const ink = '#472d49',
    bark = '#502940',
    teal = '#1e4654',
    cream = '#fff1bd',
    gold = '#ffbe62';
  function stops(g, colours) {
    colours.forEach((v, i) => {
      g.addColorStop(i / (colours.length - 1), v);
    });
    return g;
  }
  const grad = (y, t, ...colors) => stops(c.createLinearGradient(0, y, 0, t), colors);
  const across = (x, t, ...colors) => stops(c.createLinearGradient(x, 0, t, 0), colors);
  function shape(p, f, s, w = 2) {
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      c.stroke(p);
    }
    return p;
  }
  const path = (d, ...a) => shape(new Path2D(d), ...a);
  const line = (d, s, w) => path(d, null, s, w);
  function oval(x, y, a, b, f, s, w, rot = 0) {
    const p = new Path2D();
    p.ellipse(x, y, a, b, rot, 0, tau);
    return shape(p, f, s, w);
  }
  function box(x, y, w, h, r, ...a) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    return shape(p, ...a);
  }
  function at(x, y, fn, rot = 0, sx = 1, sy = sx) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(sx, sy);
    fn();
    c.restore();
  }
  function clip(p, fn) {
    c.save();
    c.clip(p);
    fn();
    c.restore();
  }
  function glow(x, y, r, color, stretch = 1) {
    at(
      x,
      y,
      () =>
        oval(
          0,
          0,
          r,
          r,
          stops(c.createRadialGradient(0, 0, 0, 0, 0, r), [color, `${color.slice(0, 7)}00`]),
        ),
      0,
      1,
      stretch,
    );
  }
  function star(x, y, r, f = cream) {
    at(x, y, () => path('M0 -12 Q1 -2 8 0 Q1 1 0 12 Q-1 1 -8 0 Q-1 -2 0 -12Z', f), 0, r / 12);
  }
  function leaf(x, y, l, a = 0, light = '#93de92', dark = '#286560') {
    at(
      x,
      y,
      () => {
        path('M0 0 Q-12 -11 0 -25 Q12 -10 0 0Z', grad(-24, 0, light, dark), '#214e52b0', 1.6);
        line('M0 -2L0 -18', '#f2ffb579', 1.5);
      },
      a,
      l / 25,
    );
  }
  function bloom(x, y, r, f = '#ffb9ce', centre = '#ffc458') {
    at(
      x,
      y,
      () => {
        for (let i = 0; i < 5; i++)
          oval(
            Math.sin((tau * i) / 5) * 5,
            -Math.cos((tau * i) / 5) * 5,
            4.5,
            5.5,
            grad(-11, 9, '#fffceb', f),
            '#64395366',
            1,
            (tau * i) / 5,
          );
        oval(0, 0, 3.8, 3.8, centre, '#945047', 1);
        oval(-1, -1, 1.7, 1.5, '#ffffd5');
      },
      rand() * 2,
      r / 10,
    );
  }
  function sprig(x, y, r) {
    for (let i = -2; i <= 2; i++)
      leaf(
        x,
        y,
        r * (0.64 + 0.37 * rand()),
        i * 0.58,
        pick(['#adeda0', '#60c998', '#7cddac', '#b0d971']),
      );
  }
  function vine(d, x, y, len, n = 10) {
    line(d, teal, 5);
    line(d, '#79b870', 2);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.4) / n,
        xx = x + Math.sin(t * 6) * 8,
        yy = y + t * len;
      leaf(xx, yy, 14 + rand() * 14, i % 2 ? 2 : -2);
      if (i % 3 === 1) bloom(xx, yy, 6 + rand() * 4, pick(['#c690ff', '#f086bd', '#ffd884']));
    }
  }
  function pendant(x, y, r = 1) {
    at(
      x,
      y,
      () => {
        glow(0, 1, 67, '#ffb542ba');
        oval(0, -26, 5, 7, null, bark, 3);
        path(
          'M-14 -13 L14 -13 L10 14 L0 21 L-10 14Z',
          grad(-15, 18, '#ff923b', '#ffffaa', '#ff972e'),
          bark,
          3,
        );
        path(
          'M-18 -12 Q-14 -19 0 -25 Q12 -20 18 -12 Z M-12 13 L12 13 L0 24Z',
          grad(-24, 23, '#ffdd79', '#c56330', '#7a3540'),
          bark,
          3,
        );
        line('M-13 -14L9 -14 M-9 13H6', '#ffdc75', 2);
        star(0, 0, 11, 'white');
        oval(0, 25, 3, 4, gold, bark, 1.5);
        glow(0, 1, 27, '#ffec8c99');
      },
      0,
      r,
    );
  }
  function cap(x, y, r, hue = '#ec677b') {
    at(
      x,
      y,
      () => {
        oval(1, 0, 15, 4, '#26243c57');
        path(
          'M-5 -1 Q-1 -8 -6 -15 L5 -15 Q3 -8 7 -1 Q0 2 -5 -1Z',
          grad(-14, 0, '#aa6873', '#fff6c4'),
          bark,
          2,
        );
        path(
          'M-15 -13 Q-13 -28 -2 -28 Q12 -29 15 -14 Q9 -7 -15 -13Z',
          grad(-30, -10, '#fff3b1', hue, '#89365d'),
          bark,
          2,
        );
        for (const [a, b, w] of [
          [-7, -19, 3],
          [1, -24, 2],
          [7, -17, 3],
        ])
          oval(a, b, w, w, '#fff6d1');
        line('M-11 -13 Q2 -10 12 -14', '#ffcb97', 1.6);
      },
      0,
      r,
    );
  }
  const moon = (x, y, r) =>
    at(
      x,
      y,
      () =>
        path(
          'M2 -15 A15 15 0 1 0 15 3 Q-3 12 -3 -3 Q-3 -10 2 -15Z',
          grad(-14, 16, '#fffee0', '#ffcd59', '#ff9950'),
          '#8b4634',
          2,
        ),
      -0.4,
      r / 15,
    );
  function grain(x, y, w, h, n, color) {
    for (let i = 0; i < n; i++) {
      const px = x + rand() * w,
        py = y + rand() * h;
      oval(px, py, rand() * 2 + 0.3, 0.45 + rand(), color);
    }
  }
  return {
    c,
    at,
    clip,
    grad,
    across,
    path,
    line,
    oval,
    box,
    glow,
    star,
    leaf,
    bloom,
    sprig,
    vine,
    pendant,
    cap,
    moon,
    grain,
    pick,
    rand,
    tau,
    ink,
    bark,
    cream,
    gold,
    teal,
  };
}
