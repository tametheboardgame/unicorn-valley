import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync, appendFileSync } from 'node:fs';
// Run from an isolated candidate checkout whose public catalogue already exists.
// Hosted audit is restricted to immutable draft Everhorn origins, never production.
// No product/API mutation: real browser inputs in two disposable contexts.
const [hostArg, countArg, output, ...ids] = process.argv.slice(2);
if (
  !hostArg ||
  !/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$|^https:\/\/[a-f\d]{8}\.everhorn\.pages\.dev$/.test(
    hostArg,
  ) ||
  !Number.isInteger(Number(countArg)) ||
  !output ||
  !ids.length
) {
  throw new Error(
    'Usage: node audit_candidate.mjs http://127.0.0.1:4194 24 output.jsonl <story-id> [story-id ...]',
  );
}
if (ids.some((id) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) || new Set(ids).size !== ids.length)
  throw new Error('Invalid or duplicate story IDs');
const host = hostArg;
const expectedCount = Number(countArg);
const titles = ids.map((id) =>
  JSON.parse(readFileSync('public/stories/' + id + '/book.json', 'utf8')),
);
const log = (x) => {
  console.log(JSON.stringify(x));
  appendFileSync(output, JSON.stringify(x) + '\n');
};
const browser = await chromium.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});
const errors = [];
async function setup(viewport, mobile) {
  const ctx = await browser.newContext({
    viewport,
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: 'reduce',
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/stories/')) errors.push(r.status() + ' ' + r.url());
  });
  return [ctx, p];
}
const shelf = (p) => p.getByRole('heading', { name: 'Story House Library', exact: true });
const paper = (p) => p.locator('.story-reader-paper');
const tap = (l, mobile) => (mobile ? l.tap() : l.click());
const save = async (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem('unicorn-valley.save') ?? 'null'));
async function ready(p, title, ed, ch) {
  await p.waitForFunction(
    ({ id, ed, ch }) => {
      const r = document.querySelector('.story-reader-paper');
      return (
        r?.dataset.storyId === id &&
        r.dataset.storyEditionId === ed &&
        r.dataset.chapterId === ch &&
        r.querySelectorAll('.story-reader-block').length > 0
      );
    },
    { id: title.id, ed: ed.id, ch: ch.id },
  );
}
async function readRoute(p, route, mobile) {
  await shelf(p).waitFor();
  assert.equal(await p.locator('.story-library-book').count(), expectedCount);
  let visits = 0,
    images = 0,
    editions = 0;
  for (const title of titles) {
    const card = p.locator('.story-library-book[data-story-id="' + title.id + '"]').first();
    await card.waitFor();
    await card.scrollIntoViewIfNeeded();
    const cover = card.locator('img').first();
    if (await cover.count()) {
      await cover.evaluate((e) => e.decode());
      assert.ok((await cover.evaluate((e) => e.naturalWidth)) > 0);
    }
    for (const ed of title.editions) {
      let v = 0,
        im = 0;
      await tap(card, mobile);
      await paper(p).waitFor();
      if ((await paper(p).getAttribute('data-story-edition-id')) !== ed.id) {
        await tap(
          p.locator('.story-reader-text-switch').getByRole('button', {
            name: ed.id === 'full-classic' ? 'Classic' : 'Modern',
            exact: true,
          }),
          mobile,
        );
      }
      for (let i = 0; i < ed.chapters.length; i++) {
        const ch = ed.chapters[i];
        await ready(p, title, ed, ch);
        const all = paper(p).locator('img');
        const n = await all.count();
        const expected = ch.illustrations?.length ?? 0;
        assert.equal(n, expected, title.id + '/' + ed.id + '/' + ch.id + ' art count');
        for (let k = 0; k < n; k++) {
          const img = all.nth(k);
          await img.scrollIntoViewIfNeeded();
          await img.evaluate((e) => e.decode());
          assert.equal(await img.evaluate((e) => e.naturalWidth), 1536);
          im++;
        }
        v++;
        if (i === 1) {
          const back = p.getByRole('button', { name: /Previous (page|chapter)/ });
          await tap(back, mobile);
          await ready(p, title, ed, ed.chapters[0]);
          await tap(p.getByRole('button', { name: /Next (page|chapter)/ }), mobile);
          await ready(p, title, ed, ch);
        }
        if (i === 1 && ed.readingMode === 'flowing') {
          const plus = p.getByRole('button', { name: 'Make text larger' });
          if (await plus.isVisible()) {
            await tap(plus, mobile);
            await ready(p, title, ed, ch);
          }
        }
        if (i < ed.chapters.length - 1)
          await tap(p.getByRole('button', { name: /Next (page|chapter)/ }), mobile);
      }
      await tap(p.getByRole('button', { name: /Finish book/ }), mobile);
      await shelf(p).waitFor();
      const s = await save(p);
      const k = ed.id === title.defaultEditionId ? title.id : title.id + '::edition::' + ed.id;
      assert.equal(s.storyReading.byStoryId[k]?.completed, true, k);
      assert.equal(s.storyReading.byStoryId[k]?.percentComplete, 100, k);
      log({
        status: 'pass',
        route,
        id: title.id,
        edition: ed.id,
        visits: v,
        decodedPlacements: im,
        completion: true,
      });
      visits += v;
      images += im;
      editions++;
    }
  }
  await tap(p.getByRole('button', { name: 'Close Story House Library' }), mobile);
  await p.locator('.story-reader-overlay').waitFor({ state: 'detached' });
  log({
    status: 'route-complete',
    route,
    visits,
    decodedPlacements: images,
    editions,
    active: await p.evaluate(
      () => window.__UNICORN_VALLEY_DIAGNOSTICS__?.snapshot()?.activeScenes ?? [],
    ),
  });
}
try {
  const [ctx, p] = await setup({ width: 390, height: 844 }, true);
  if (host.startsWith('https:')) {
    const cat = await ctx.request.get(host + '/stories/catalogue.json');
    assert.ok(cat.ok());
    assert.deepEqual(
      await cat.json(),
      JSON.parse(readFileSync('public/stories/catalogue.json', 'utf8')),
      'hosted catalogue differs from expected draft',
    );
    for (const title of titles) {
      const r = await ctx.request.get(host + '/stories/' + title.id + '/book.json');
      assert.ok(r.ok());
      assert.deepEqual(
        await r.json(),
        title,
        title.id + ' hosted manifest differs from local expected',
      );
    }
    log({ status: 'immutable-hosted-manifests-match', titles: titles.length });
  }
  await p.goto(host + '/?diagnostics=1', { waitUntil: 'domcontentloaded' });
  await p.locator('[data-title-action="title-menu-story-house"]').tap();
  await readRoute(p, 'title-phone', true);
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.locator('[data-title-action="title-menu-story-house"]').tap();
  await shelf(p).waitFor();
  const s = await save(p);
  for (const title of titles)
    for (const ed of title.editions) {
      const k = ed.id === title.defaultEditionId ? title.id : title.id + '::edition::' + ed.id;
      assert.equal(s.storyReading.byStoryId[k]?.completed, true, k + ' reload');
    }
  log({ route: 'title-phone', status: 'all completion records after reload' });
  await ctx.close();
  const [ctx2, q] = await setup({ width: 1440, height: 900 }, false);
  await q.goto(host + '/?diagnostics=1', { waitUntil: 'domcontentloaded' });
  await q.waitForFunction(() =>
    window.__UNICORN_VALLEY_DIAGNOSTICS__?.snapshot().activeScenes.includes('TitleScene'),
  );
  await q.evaluate(() => window.__UNICORN_VALLEY_DIAGNOSTICS__.startScene('SunbeamVillageScene'));
  await q.waitForFunction(() =>
    window.__UNICORN_VALLEY_DIAGNOSTICS__.snapshot().activeScenes.includes('SunbeamVillageScene'),
  );
  await q.evaluate(() =>
    window.__UNICORN_VALLEY_DIAGNOSTICS__.setArcadeSpritePosition(
      'SunbeamVillageScene',
      'world-player-unicorn',
      2260,
      800,
    ),
  );
  await q.waitForTimeout(150);
  await q.keyboard.press('Enter');
  await q.waitForFunction(() =>
    window.__UNICORN_VALLEY_DIAGNOSTICS__.snapshot().activeScenes.includes('VillageInteriorScene'),
  );
  await q.evaluate(() =>
    window.__UNICORN_VALLEY_DIAGNOSTICS__.setArcadeSpritePosition(
      'VillageInteriorScene',
      'world-player-unicorn',
      960,
      805,
    ),
  );
  await q.waitForTimeout(150);
  await q.keyboard.press('Enter');
  await shelf(q).waitFor();
  await readRoute(q, 'adventure', false);
  await q.waitForFunction(() =>
    window.__UNICORN_VALLEY_DIAGNOSTICS__.snapshot().activeScenes.includes('VillageInteriorScene'),
  );
  log({ status: 'adventure-return-pass' });
  await ctx2.close();
  assert.deepEqual(errors, []);
  log({ status: 'all-pass', errors });
} catch (e) {
  log({ status: 'fail', error: String(e.stack || e), errors });
  process.exitCode = 1;
} finally {
  await browser.close();
}
