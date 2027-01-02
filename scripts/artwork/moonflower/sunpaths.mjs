// Map-space strokes are baked in two passes so the centre of each junction stays walkable.
export function avenues(b, { map, districts, pathNetwork: p, structuralPaths }) {
  const { c, rand, pick, oval, leaf, bloom, box, at } = b;
  // Keep all the broad, overlapping colour washes off the render thread.
  // The continuous base also avoids seams as the camera crosses junctions.
  c.scale(0.5, 0.5);
  c.fillStyle = b.grad(0, map.height, '#5d9f78', '#b5de91', '#9ed691', '#83bd83', '#609f77');
  c.fillRect(0, 0, map.width, map.height);
  const washes = {
    'west-approach': '#b5e8afbd',
    'high-street': '#fff4a9ab',
    'central-plaza': '#ffdf97a0',
    'willow-garden': '#69d5af94',
    residential: '#f5e8908c',
    'east-approach': '#ffeab5a8',
  };
  for (const {
    id,
    centre: { x, y },
    radiusX,
    radiusY,
  } of districts) {
    c.save();
    c.translate(x, y);
    c.scale(1, radiusY / radiusX);
    b.glow(0, 0, radiusX * 1.6, washes[id]);
    c.restore();
  }
  for (let i = 0; i < 150; i++) {
    b.glow(
      rand() * map.width,
      rand() * map.height,
      rand() * 136 + 74,
      i % 3 ? '#fff29537' : '#1c757339',
    );
  }
  lawn(b, map.width, map.height);
  const routes = structuralPaths
    ? structuralPaths.map(({ points, outerWidth, innerWidth }) => [points, outerWidth, innerWidth])
    : [
        ...p.mainApproaches.map((a) => [a, 126, 94]),
        ...p.shopBranches.map((a) => [a, 76, 54]),
        [p.willowBranch, 76, 54],
        [p.southernRoad, 84, 60],
        ...p.residentialSideRoads.map((a) => [a, 68, 48]),
        ...p.residentialBranches.map((a) => [a, 62, 44]),
        [p.chessPlazaBranch, 72, 52],
      ];
  for (const [k, extra, col] of [
    [1, 8, '#43694455'],
    [1, 0, '#94715b'],
    [1, -6, '#cb9466'],
    [1, -10, '#fada98'],
    [2, 3, '#d79e69'],
    [2, 0, '#f2d094'],
  ]) {
    for (const [points, w, n] of routes) {
      const d = new Path2D();
      d.moveTo(points[0].x, points[0].y);
      for (const q of points.slice(1)) d.lineTo(q.x, q.y);
      c.strokeStyle = col;
      c.lineWidth = (k === 1 ? w : n) + extra;
      c.stroke(d);
    }
  }
  function nearRoad(x, y, margin, except) {
    return routes.some(
      ([points, w]) =>
        points !== except &&
        points.slice(1).some((q, i) => {
          const a = points[i],
            dx = q.x - a.x,
            dy = q.y - a.y;
          const t = Math.max(
            0,
            Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)),
          );
          return Math.hypot(x - a.x - t * dx, y - a.y - t * dy) < w / 2 + margin;
        }),
    );
  }
  for (const [points, w, n] of routes) {
    for (let j = 1; j < points.length; j++) {
      const a = points[j - 1],
        dx = points[j].x - a.x,
        dy = points[j].y - a.y,
        d = Math.hypot(dx, dy),
        angle = Math.atan2(dy, dx),
        count = Math.ceil(d / 24);
      for (let i = 0; i < count; i++) {
        const x = a.x + ((i + 0.5) * dx) / count,
          y = a.y + ((i + 0.5) * dy) / count;
        at(
          x,
          y,
          () => {
            for (let z = 0; z < 4; z++) {
              const px = rand() * 24 - 12,
                py = (rand() - 0.5) * (n - 12);
              oval(
                px,
                py,
                2 + rand() * 8,
                1 + rand() * 3,
                pick(['#ffefb7a1', '#bc714545', '#e2a76c8a']),
              );
            }
            for (const s of [-1, 1]) {
              const py = (s * (w + n)) / 4,
                h = (w - n) * 0.5 - 4;
              // Keep Meadow branch kerbs clear of adjoining routes.
              if (
                structuralPaths &&
                nearRoad(x - Math.sin(angle) * py, y + Math.cos(angle) * py, -4, points)
              )
                continue;
              box(
                (-d / count) * 0.48,
                py - h / 2,
                (d / count) * 0.96,
                h,
                4,
                pick(['#d18859', '#e9af72', '#e0a077', '#f6c784']),
                '#ac704866',
                1.5,
              );
              box((-d / count) * 0.4, py - h / 2, (d / count) * 0.7, 2, 1, '#fff1b6');
            }
          },
          angle,
        );
        for (const s of [-1, 1]) {
          const px = x - s * Math.sin(angle) * (w * 0.5 + 6),
            py = y + s * Math.cos(angle) * (w * 0.5 + 6);
          if (rand() > 0.27 || nearRoad(px, py, 3)) continue;
          oval(px, py + 3, 17, 6, '#31554462');
          for (let m = -1; m <= 1; m++) leaf(px + m * 4, py, 10 + rand() * 10, m * 0.8);
          if (rand() < 0.55)
            bloom(px, py - 8, 5 + rand() * 4, pick(['#ffc854', '#ff95ae', '#fffbe4']));
        }
      }
    }
  }
}

function lawn(b, w, h) {
  const { oval, rand, pick, bloom, line } = b;

  for (let i = 0; i < 5300; i++) {
    const x = 18 + rand() * (w - 36),
      y = 18 + rand() * (h - 36);
    oval(
      x,
      y,
      2 + rand() * 14,
      1 + rand() * 6,
      pick(['#0952431c', '#fff5aa42', '#12654d14']),
      null,
      0,
      rand() - 0.5,
    );
    if (i % 6) continue;
    line(`M${x - 6} ${y - 4}l6 5 4 -8`, '#28795869', 2.6);
    line(`M${x} ${y}l-3 -7`, '#f6ffafbb', 2);
    if (i % 3 === 0) bloom(x + 4, y - 5, rand() * 3 + 4, pick(['#ffe765', '#fff3df', '#ffa4c4']));
  }
}

export function plaza(b, w, h) {
  const { c, oval, at, tau, grad, line, path, star, rand } = b;
  c.translate(w / 2, h / 2);
  c.scale(1, 0.705);
  oval(0, 4, 308, 309, '#83503950');
  oval(0, 0, 302, 302, grad(-300, 300, '#fff1b1', '#d18f61'), '#b0784c', 4);
  for (let i = 0; i < 48; i++) {
    at(
      0,
      0,
      () => {
        path('M-18 -298L18 -298L16 -270L-16 -270Z', i % 3 ? '#ffc57e' : '#ffe3a5', '#b87355', 2);
        line('M-14 -294H14', '#fff0b1', 3);
        if (i % 4 === 0) star(0, -284, 12, '#b76c3f');
      },
      (i * tau) / 48,
    );
  }
  oval(0, 0, 267, 267, grad(-267, 267, '#ffe4a3', '#eebe85', '#f7cf92'), '#ac694d', 4);
  for (let i = 0; i < 430; i++)
    oval(
      (rand() - 0.5) * 350,
      (rand() - 0.5) * 350,
      1 + rand() * 6,
      2 + rand() * 3,
      i % 2 ? '#fff9c756' : '#bb704625',
    );
  for (let i = 0; i < 16; i++)
    at(
      0,
      0,
      () => {
        const l = i % 2 ? 217 : 255;
        path(
          `M-34 -147Q-12 -177 0 -${l}Q12 -177 34 -147Z`,
          grad(-l, -145, '#fff6bf', '#f5c26b'),
          '#cc8b54',
          3,
        );
        path(`M0 -${l - 12}L0 -147H-23Z`, '#fff8caad');
        if (i % 2) star(0, -243, 16, '#fffae1');
      },
      (i * tau) / 16,
    );
  for (const [r, col] of [
    [174, '#a76d4c'],
    [170, '#fff6c1'],
    [165, '#65a78c'],
    [152, '#8d6149'],
    [148, '#ffc976'],
  ])
    oval(0, 0, r, r, col);
  for (let i = 0; i < 28; i++) at(0, 0, () => oval(0, -159, 3, 3, '#ffebae'), (tau * i) / 28);
}
