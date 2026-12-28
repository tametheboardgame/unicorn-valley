import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync, appendFileSync } from 'node:fs';
const [host, out] = process.argv.slice(2);
if (
  !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$|^https:\/\/[a-f\d]{8}\.everhorn\.pages\.dev$/.test(
    host ?? '',
  ) ||
  !out
)
  throw Error('Pass loopback or immutable draft origin and output path');
const catalogue = JSON.parse(readFileSync('public/stories/catalogue.json', 'utf8')).stories;
const ids = [
  'the-tale-of-benjamin-bunny',
  'goldilocks-and-the-three-bears',
  'the-velveteen-rabbit',
  'little-red-riding-hood',
  'the-emperors-new-clothes',
  'the-snow-queen',
  'the-wind-in-the-willows',
  'the-secret-garden',
  'the-missing-moonflower',
  'the-rainbow-meadow-mystery',
];
const log = (r) => {
  console.log(JSON.stringify(r));
  appendFileSync(out, JSON.stringify(r) + '\n');
};
const b = await chromium.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});
try {
  const ctx = await b.newContext({
      viewport: { width: 800, height: 1280 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
    }),
    p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/stories/')) errors.push(r.status() + ' ' + r.url());
  });
  await p.goto(host, { waitUntil: 'domcontentloaded' });
  await p.locator('[data-title-action="title-menu-story-house"]').tap();
  await p.getByRole('heading', { name: 'Story House Library', exact: true }).waitFor();
  const cards = p.locator('.story-library-book');
  const actual = () => cards.evaluateAll((x) => x.map((e) => e.dataset.storyId).sort());
  const check = async (expected) => {
    await p.waitForFunction(
      (e) =>
        JSON.stringify(
          [...document.querySelectorAll('.story-library-book')]
            .map((x) => x.dataset.storyId)
            .sort(),
        ) === JSON.stringify(e),
      [...expected].sort(),
      { timeout: 10000, polling: 100 },
    );
    assert.deepEqual(await actual(), [...expected].sort());
  };
  await check(catalogue.map((x) => x.id));
  await p.getByRole('button', { name: /Search$/ }).tap();
  const search = p.getByRole('searchbox', { name: 'Search Story House books' });
  for (const id of ids) {
    const title = catalogue.find((x) => x.id === id);
    await search.fill(title.title);
    await p.locator('.story-library-book[data-story-id="' + id + '"]').waitFor();
    assert.ok((await actual()).includes(id));
    log({ status: 'pass', test: 'title-search', id });
  }
  await search.fill("Quill's Valley Tales");
  const series = [
    'the-lantern-at-the-edge-of-the-woods',
    'the-missing-moonflower',
    'the-rainbow-meadow-mystery',
  ];
  await check(series);
  assert.deepEqual(
    catalogue
      .filter((x) => series.includes(x.id))
      .sort((a, b) => a.series.order - b.series.order)
      .map((x) => [x.id, x.series.order]),
    series.map((id, i) => [id, i + 1]),
  );
  log({ status: 'pass', test: 'series search and order metadata', ids: series });
  await search.fill('');
  await check(catalogue.map((x) => x.id));
  await p.getByRole('button', { name: /Filters$/ }).tap();
  for (const [label, key, value] of [
    ['formats', 'format', 'Picture Book'],
    ['genres', 'genres', 'Mystery'],
    ['reading', 'audiences', 'Early Reader'],
    ['lengths', 'length', 'Longer Read'],
  ]) {
    const elm = p.getByRole('combobox', { name: 'Filter books by ' + label });
    await elm.selectOption(value);
    const e = catalogue
      .filter((x) =>
        Array.isArray(x.discovery[key])
          ? x.discovery[key].includes(value)
          : x.discovery[key] === value,
      )
      .map((x) => x.id);
    await check(e);
    log({ status: 'pass', test: 'filter ' + label, value, count: e.length });
    await elm.selectOption('');
    await check(catalogue.map((x) => x.id));
  }
  await p.getByRole('button', { name: 'Switch between classic and modern book covers' }).tap();
  for (const id of ids) {
    const card = p.locator('.story-library-book[data-story-id="' + id + '"]');
    await card.scrollIntoViewIfNeeded();
    const img = card.locator('img').first();
    await img.evaluate((e) => e.decode());
    assert.equal(await img.evaluate((e) => e.naturalWidth), 1536);
  }
  log({ status: 'pass', test: 'classic cover preference falls back to 10 new modern images' });
  await p.getByRole('button', { name: 'Switch between classic and modern book covers' }).tap();
  await p.getByRole('button', { name: 'Close Story House Library' }).tap();
  await p.locator('.story-reader-overlay').waitFor({ state: 'detached' });
  assert.deepEqual(errors, []);
  log({ status: 'all-pass', errors });
  await ctx.close();
} finally {
  await b.close();
}
