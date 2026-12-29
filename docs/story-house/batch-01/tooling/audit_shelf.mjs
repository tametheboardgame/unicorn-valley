import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync, appendFileSync } from 'node:fs';

// Restrict to loopback or an immutable, non-production Everhorn preview.
const [host, count, out] = process.argv.slice(2);
if (
  !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$|^https:\/\/[a-f\d]{8}\.everhorn\.pages\.dev$/.test(
    host ?? '',
  ) ||
  !Number.isInteger(Number(count)) ||
  !out
)
  throw new Error(
    'Usage: node audit_shelf.mjs <loopback or immutable preview origin> <expected count> <output.jsonl>',
  );
const catalogue = JSON.parse(readFileSync('public/stories/catalogue.json', 'utf8'));
const ids = (Array.isArray(catalogue) ? catalogue : catalogue.stories).map((x) => x.id).sort();
assert.equal(ids.length, Number(count));
const browser = await chromium.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});
const log = (r) => {
  console.log(JSON.stringify(r));
  appendFileSync(out, JSON.stringify(r) + '\n');
};
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.url().includes('/stories/') && r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  await p.goto(host, { waitUntil: 'domcontentloaded' });
  await p.locator('[data-title-action="title-menu-story-house"]').tap();
  await p.getByRole('heading', { name: 'Story House Library', exact: true }).waitFor();
  const cards = p.locator('.story-library-book');
  assert.deepEqual(
    (await cards.evaluateAll((items) => items.map((x) => x.dataset.storyId))).sort(),
    ids,
  );
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [700, 900],
    [800, 1280],
    [844, 390],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(100);
    const violations = await cards.evaluateAll((items) =>
      items.flatMap((card) => {
        const d = card.querySelector('.story-library-description')?.getBoundingClientRect(),
          m = card.querySelector('.story-library-meta')?.getBoundingClientRect(),
          c = card.getBoundingClientRect();
        return !d || !m || d.bottom > m.top + 1 || m.bottom > c.bottom + 1 || c.width < 1
          ? [card.dataset.storyId]
          : [];
      }),
    );
    assert.deepEqual(violations, [], `${width}x${height} shelf overlap`);
    log({ status: 'pass', width, height, cards: ids.length, violations });
  }
  if (host.startsWith('https:')) {
    const r = await ctx.request.get(host + '/stories/catalogue.json');
    assert.ok(r.ok());
    assert.deepEqual(
      await r.json(),
      catalogue,
      'immutable preview catalogue differs from local expected',
    );
  }
  assert.deepEqual(errors, []);
  log({ status: 'all-pass', errors });
  await ctx.close();
} finally {
  await browser.close();
}
