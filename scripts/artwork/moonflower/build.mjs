// Offline only. Run node scripts/artwork/moonflower/build.mjs after changing a plate.
// Keep each scene independent. Pass interior to regenerate just the interior.
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { writeFile, readFile } from 'node:fs/promises';
// Read the game's typed points directly. A moved shop or path must not leave a
// second, independently authored road behind in the artwork.
async function streetLayout(scene) {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    if (scene === 'beach') {
      const map = await server.ssrLoadModule('/src/game/world/StarlightBeachMap.ts');
      const {
        BEACH_BOARDWALKS: walks,
        buildBoardwalkPlankSeams,
        clipBoardwalkSeam,
      } = await server.ssrLoadModule('/src/game/world/BeachTransportArt.ts');
      const earlier = [];
      const seams = [];
      for (const { points, width } of walks) {
        for (const { from, to, direction } of buildBoardwalkPlankSeams(points, width)) {
          for (const seam of clipBoardwalkSeam(from, to, earlier))
            seams.push({ ...seam, direction });
        }
        earlier.push(...points.slice(1).map((to, i) => ({ from: points[i], to, width })));
      }
      const { width, height, colliders } = map.STARLIGHT_BEACH_MAP;
      return {
        width,
        height,
        colliders,
        walks,
        seams,
        coast: map.BEACH_COAST,
        pools: map.BEACH_POOLS,
        station: map.BEACH_STATION,
        rails: map.BEACH_PIER_RAILS,
      };
    }
    if (scene === 'meadow') {
      const { RAINBOW_MEADOW_LAYOUT } = await server.ssrLoadModule(
        '/src/game/world/RainbowMeadowMap.ts',
      );
      const { bounds, structuralPaths, natureFeatures } = RAINBOW_MEADOW_LAYOUT;
      return {
        bounds,
        structuralPaths,
        pond: natureFeatures.pond,
        gorge: RAINBOW_MEADOW_LAYOUT.crystalBrookGatewayArea,
      };
    }
    return (await server.ssrLoadModule('/src/game/world/SunbeamVillageLayout.ts'))
      .SUNBEAM_VILLAGE_LAYOUT;
  } finally {
    await server.close();
  }
}
const browser = await chromium.launch({ args: ['--disable-gpu'] });
try {
  const page = await browser.newPage();
  await page.route('http://art.local/**', async (route) => {
    const file = new URL(route.request().url()).pathname.slice(1);
    if (!file)
      return route.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><title>Moonflower</title>',
      });
    if (!/^[a-z]+\.mjs$/.test(file)) return route.abort();
    await route.fulfill({
      contentType: 'text/javascript',
      body: await readFile(new URL(file, import.meta.url)),
    });
  });
  await page.goto('http://art.local/');
  for (const scene of [
    'glade',
    'nook',
    'interior',
    'village',
    'shops',
    'salon',
    'meadow',
    'beach',
  ]) {
    if (process.argv[2] && process.argv[2] !== scene) continue;
    const palettes =
      scene === 'interior'
        ? (await import('../../../src/game/home/CottageFurnitureVariantCatalogue.ts'))
            .COTTAGE_PALETTES
        : {};
    const layout = ['village', 'meadow', 'beach'].includes(scene)
      ? await streetLayout(scene)
      : null;
    const decorations = [];
    if (scene === 'interior') {
      const { COTTAGE_DECORATION_PROFILES, getCottageDecorationVisualKind } = await import(
        '../../../src/game/home/CottageDecorationCatalogue.ts'
      );
      for (const [id, profile] of Object.entries(COTTAGE_DECORATION_PROFILES)) {
        decorations.push({
          id,
          kind: getCottageDecorationVisualKind(id),
          colour: profile.previewColour,
        });
      }
    }
    const { image, frames } = await page.evaluate(
      async ({ name, palettes, decorations, layout }) => {
        const { brush } = await import('./brush.mjs');
        const { plates } = await import(`./${name}.mjs`);
        const items = plates(palettes, decorations, layout).sort(
          // Pack the village's larger landscape first, then fill the narrow gutters.
          (a, b) =>
            name === 'village'
              ? b[1] * b[2] - a[1] * a[2]
              : Math.max(b[1], b[2]) - Math.max(a[1], a[2]),
        );
        const width = name === 'nook' ? 1536 : 2048;
        let space = [[0, 0, width, 2048]],
          bottom = 0;
        const frames = {};
        for (const [key, w, h] of items) {
          const W = w + 4,
            H = h + 4;
          const slot = space
            .filter((r) => r[2] >= W && r[3] >= H)
            .sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
          if (!slot) throw Error(`Atlas full at ${key}`);
          const [x, y] = slot;
          frames[key] = {
            frame: { x: x + 2, y: y + 2, w, h },
            rotated: false,
            trimmed: false,
            sourceSize: { w, h },
            spriteSourceSize: { x: 0, y: 0, w, h },
          };
          bottom = Math.max(bottom, y + H);
          const rest = space
            .flatMap(([l, t, a, b]) => {
              if (l >= x + W || t >= y + H || l + a <= x || t + b <= y) return [[l, t, a, b]];
              return [
                [l, t, x - l, b],
                [l, t, a, y - t],
                [x + W, t, l + a - x - W, b],
                [l, y + H, a, t + b - y - H],
              ];
            })
            .filter((r) => r[2] > 0 && r[3] > 0);
          space = rest.filter(
            ([l, t, a, b], i) =>
              !rest.some(
                ([u, v, m, n], j) =>
                  i !== j &&
                  u <= l &&
                  v <= t &&
                  u + m >= l + a &&
                  v + n >= t + b &&
                  (m > a || n > b || j < i),
              ),
          );
        }
        const atlas = document.createElement('canvas');
        atlas.width = width;
        atlas.height = bottom;
        const ctx = atlas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        for (const [key, w, h, draw] of items) {
          const { x, y } = frames[key].frame;
          const tile = document.createElement('canvas');
          tile.width = w * 2;
          tile.height = h * 2;
          const c = tile.getContext('2d');
          c.scale(2, 2);
          c.lineJoin = c.lineCap = 'round';
          draw(brush(c, key), w, h);
          ctx.drawImage(tile, x, y, w, h);
          // Extrude the outer texel for scaled terrain edges.
          for (const i of [0, 1]) {
            ctx.drawImage(atlas, x, y + i * (h - 1), w, 1, x, y - 1 + i * (h + 1), w, 1);
            ctx.drawImage(atlas, x + i * (w - 1), y, 1, h, x - 1 + i * (w + 1), y, 1, h);
          }
        }
        return { image: atlas.toDataURL('image/webp', 0.92).split(',')[1], frames };
      },
      { name: scene, palettes, decorations, layout },
    );
    const target = `public/art/moonflower/${scene}`;
    await writeFile(`${target}.webp`, Buffer.from(image, 'base64'));
    await writeFile(`${target}.json`, `${JSON.stringify({ frames }, null, 2)}\n`);
    console.log(scene, Object.keys(frames).length, Math.round((image.length * 0.75) / 1024), 'KiB');
  }
} finally {
  await browser.close();
}
