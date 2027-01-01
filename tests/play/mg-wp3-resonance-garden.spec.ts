import { expect, test } from '@playwright/test';
import { createCrystalariumFullState } from '../../src/game/minigames/crystalarium/CrystalariumFullRules';
import { readCrystalariumPotion } from '../../src/game/minigames/crystalarium/CrystalariumPotionRules';
import { SANDBOX_KEY, enterResonanceGarden } from '../support/resonanceGarden';
import {
  clickNamedObject,
  openDiagnostics,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';

test.describe('C22A passive first-lesson spotlight over canonical buttons', () => {
  for (const viewport of [
    { width: 960, height: 560 },
    { width: 1280, height: 720 },
    { width: 1440, height: 900 },
  ]) {
    test(`keeps the live target and directional cue clear at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await enterResonanceGarden(page, true, true);
      const live = page.locator('[data-crystalarium-live="true"]');
      const spotlight = live.locator('[data-crystalarium-spotlight="true"]');
      const grow = live.locator('[data-crystalarium-action="well-low"]');
      await expect(spotlight).toBeVisible();
      await expect(grow).toBeEnabled();
      await expect(grow).toHaveAttribute('aria-describedby', 'crystalarium-live-guide-instruction');
      const geometry = await live.evaluate((root) => {
        const target = root.querySelector<HTMLElement>('[data-crystalarium-guide-target]');
        const overlay = root.querySelector<HTMLElement>('[data-crystalarium-spotlight]');
        const cue = overlay?.querySelector<HTMLElement>('.crystalarium-live-spotlight-arrow');
        const shades = Array.from(
          overlay?.querySelectorAll<HTMLElement>('.crystalarium-live-spotlight-shade') ?? [],
        );
        if (!target || !overlay || !cue) throw new Error('C22 live spotlight is absent');
        const t = target.getBoundingClientRect();
        const a = cue.getBoundingClientRect();
        const separation =
          a.right <= t.left || a.left >= t.right || a.bottom <= t.top || a.top >= t.bottom;
        const center = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2);
        return {
          overlayPointer: getComputedStyle(overlay).pointerEvents,
          shadePointers: shades.map((panel) => getComputedStyle(panel).pointerEvents),
          arrowPointer: getComputedStyle(cue).pointerEvents,
          arrowVisible: getComputedStyle(cue).display !== 'none',
          arrowAwayFromTarget: separation,
          centerIsRealButton: center === target || target.contains(center),
          shades: shades.length,
        };
      });
      expect(geometry.shades).toBe(4);
      expect(geometry.overlayPointer).toBe('none');
      expect(geometry.shadePointers).toEqual(['none', 'none', 'none', 'none']);
      expect(geometry.arrowPointer).toBe('none');
      expect(geometry.arrowVisible).toBe(true);
      expect(geometry.arrowAwayFromTarget).toBe(true);
      expect(geometry.centerIsRealButton).toBe(true);

      // Sound is a safe exception; its redraw cannot strand the spotlight.
      await live.locator('[data-crystalarium-action="sound"]').click();
      await expect(spotlight).toBeVisible();
      await expect(grow).toBeEnabled();
      await grow.click();
      await expect(live.locator('.crystalarium-live-guide')).toContainText('2 of 5');
      const pick = live.locator('.crystalarium-live-cell.is-guide-focus');
      await expect(pick).toHaveAttribute('aria-describedby', 'crystalarium-live-guide-instruction');
      await pick.click();
      await expect(live.locator('.crystalarium-live-guide')).toContainText('3 of 5');
      await expect(live.locator('.crystalarium-live-cell.is-guide-focus')).toHaveAttribute(
        'aria-describedby',
        'crystalarium-live-guide-instruction',
      );
      await live.locator('.crystalarium-live-cell.is-guide-focus').click();
      await expect(live.locator('.crystalarium-live-guide')).toContainText('4 of 5');
      await expect(live.locator('[data-crystalarium-goal-preview="true"]')).toHaveAttribute(
        'aria-describedby',
        'crystalarium-live-guide-instruction',
      );
      await expect(live.locator('[data-crystalarium-action="offer"]')).toBeDisabled();
      await live.locator('[data-crystalarium-action="goal-continue"]').click();
      await expect(live.locator('.crystalarium-live-guide')).toContainText('5 of 5');
      await expect(live.locator('.crystalarium-live-order-card.is-guide-focus')).toHaveAttribute(
        'aria-describedby',
        'crystalarium-live-guide-instruction',
      );
      await live.locator('[data-crystalarium-action="skip-guide"]').click();
      await expect(spotlight).toHaveCount(0);
      await expect(live.locator('.crystalarium-live-guide')).toHaveCount(0);
      await expect(live.locator('[data-crystalarium-cell]')).toHaveCount(42);
    });
  }
});

test.describe('C23A native touchscreen and tablet card readability', () => {
  test.use({ hasTouch: true });

  for (const portrait of [true, false]) {
    test(`real touch drags one held tutorial crystal on ${portrait ? 'phone' : 'tablet'}`, async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'chromium', 'CDP touchscreen input is Chromium-specific');
      test.setTimeout(90_000);
      await page.setViewportSize(
        portrait ? { width: 390, height: 844 } : { width: 1024, height: 768 },
      );
      await enterResonanceGarden(page, true, !portrait);
      const root = page.locator(
        portrait ? '[data-crystalarium-portrait="true"]' : '[data-crystalarium-live="true"]',
      );
      const guide = root.locator(
        portrait ? '.crystalarium-portrait-guide' : '.crystalarium-live-guide',
      );
      await root
        .locator(
          portrait ? '[data-crystalarium-action="grow"]' : '[data-crystalarium-action="well-low"]',
        )
        .tap();
      await expect(guide).toContainText('2 of 5');
      const source = root.locator('[data-crystalarium-cell="2"]');
      const target = root.locator('[data-crystalarium-cell="0"]');
      await source.scrollIntoViewIfNeeded();
      const a = await source.boundingBox();
      const b = await target.boundingBox();
      if (!a || !b) throw new Error('First tutorial crystal pair must be visible');
      const start = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
      const finish = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      const cd = await page.context().newCDPSession(page);
      await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
      for (let i = 1; i <= 8; i += 1) {
        await cd.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [
            {
              x: start.x + ((finish.x - start.x) * i) / 8,
              y: start.y + ((finish.y - start.y) * i) / 8,
            },
          ],
        });
        if (i === 3) {
          await expect(guide).toContainText('3 of 5');
          await expect(page.locator('.crystalarium-drag-ghost')).toBeVisible();
        }
      }
      await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect(guide).toContainText('4 of 5');
      await expect(page.locator('.crystalarium-drag-ghost')).toHaveCount(0);
      const saved = await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
        SANDBOX_KEY,
      );
      expect(saved.merges).toBe(1);
      expect(saved.cells[2]).toBeNull();
      expect(await page.evaluate(() => localStorage.getItem('unicorn-valley.save'))).toBeNull();
    });
  }

  test('real cancelled touch leaves the saved board unchanged', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'CDP touchscreen input is Chromium-specific');
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await enterResonanceGarden(page, true);
    const root = page.locator('[data-crystalarium-portrait="true"]');
    await root.locator('[data-crystalarium-action="grow"]').tap();
    const before = await page.evaluate((key) => localStorage.getItem(key), SANDBOX_KEY);
    const source = await root.locator('[data-crystalarium-cell="2"]').boundingBox();
    if (!source) throw new Error('Tutorial crystal is not visible');
    const start = { x: source.x + source.width / 2, y: source.y + source.height / 2 };
    const cd = await page.context().newCDPSession(page);
    await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    await cd.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: start.x + 18, y: start.y + 18 }],
    });
    await expect(root.locator('.crystalarium-portrait-guide')).toContainText('3 of 5');
    await cd.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await expect(root.locator('.crystalarium-portrait-guide')).toContainText('2 of 5');
    expect(await page.evaluate((key) => localStorage.getItem(key), SANDBOX_KEY)).toBe(before);
  });
});

test.describe('C23B tablet portrait gives the board and orders their own full-width rows', () => {
  test.use({ hasTouch: true });

  for (const viewport of [
    { width: 768, height: 1024 },
    { width: 820, height: 1180 },
    { width: 1024, height: 1366 },
  ]) {
    test(`stacks tools above large swipeable orders at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await enterResonanceGarden(page, false, true, {
        ...createCrystalariumFullState(),
        completed: 8,
      });
      const live = page.locator('[data-crystalarium-live="true"]');
      await expect(live).toBeVisible();
      await expect(page.locator('[data-crystalarium-portrait="true"]')).toBeHidden();
      await expect(live.locator('[data-crystalarium-cell]')).toHaveCount(42);
      const layout = await live.evaluate((root) => {
        const rect = (selector: string) => {
          const element = root.querySelector<HTMLElement>(selector);
          if (!element) throw new Error('Missing C23B component: ' + selector);
          const box = element.getBoundingClientRect();
          return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
        };
        const icons = Array.from(
          root.querySelectorAll<HTMLImageElement>(
            '.crystalarium-live-order-card.has-three-goals .crystalarium-live-goal img',
          ),
          (icon) => icon.getBoundingClientRect().width,
        );
        const socket = root.querySelector<HTMLElement>('[data-crystalarium-cell="0"]');
        return {
          garden: rect('.crystalarium-live-garden'),
          producers: rect('.crystalarium-live-producers'),
          tools: rect('.crystalarium-live-tools'),
          orders: rect('.crystalarium-live-orders'),
          firstSocket: socket?.getBoundingClientRect().width ?? 0,
          icons,
          documentOverflowX: document.documentElement.scrollWidth - innerWidth,
          documentOverflowY: document.documentElement.scrollHeight - innerHeight,
        };
      });
      expect(layout.producers.left).toBeGreaterThan(layout.garden.left);
      expect(layout.tools.top).toBeGreaterThanOrEqual(layout.garden.bottom);
      expect(layout.orders.top).toBeGreaterThanOrEqual(layout.tools.bottom);
      expect(layout.orders.right - layout.orders.left).toBeGreaterThan(viewport.width * 0.85);
      expect(layout.firstSocket).toBeGreaterThanOrEqual(48);
      expect(layout.icons).toHaveLength(3);
      for (const imageWidth of layout.icons) {
        expect(imageWidth).toBeGreaterThanOrEqual(72);
      }
      expect(layout.documentOverflowX).toBeLessThanOrEqual(1);
      expect(layout.documentOverflowY).toBeLessThanOrEqual(1);
      await expect(live.locator('[data-crystalarium-action="exit"]')).toBeEnabled();
    });
  }

  test('rotation restores the landscape three-column composition without resetting orders', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await enterResonanceGarden(page, false, true, {
      ...createCrystalariumFullState(),
      completed: 8,
    });
    const live = page.locator('[data-crystalarium-live="true"]');
    const relativeOrderPosition = () =>
      live.evaluate((root) => {
        const garden = root.querySelector<HTMLElement>('.crystalarium-live-garden');
        const orders = root.querySelector<HTMLElement>('.crystalarium-live-orders');
        if (!garden || !orders) throw new Error('C23B rotating panels missing');
        const board = garden.getBoundingClientRect();
        const cards = orders.getBoundingClientRect();
        return {
          boardRight: board.right,
          boardBottom: board.bottom,
          cardsLeft: cards.left,
          cardsTop: cards.top,
        };
      });
    const portrait = await relativeOrderPosition();
    expect(portrait.cardsTop).toBeGreaterThanOrEqual(portrait.boardBottom);
    const stored = await page.evaluate((key) => localStorage.getItem(key), SANDBOX_KEY);
    await page.setViewportSize({ width: 1024, height: 768 });
    const landscape = await relativeOrderPosition();
    expect(landscape.cardsLeft).toBeGreaterThanOrEqual(landscape.boardRight);
    await expect(live.locator('.crystalarium-live-order-card.has-three-goals')).toHaveCount(1);
    await page.setViewportSize({ width: 768, height: 1024 });
    const restored = await relativeOrderPosition();
    expect(restored.cardsTop).toBeGreaterThanOrEqual(restored.boardBottom);
    expect(await page.evaluate((key) => localStorage.getItem(key), SANDBOX_KEY)).toBe(stored);
  });

  test('tutorial keeps the real highlighted well and order rail visible on a portrait tablet', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await enterResonanceGarden(page, true, true);
    const live = page.locator('[data-crystalarium-live="true"]');
    await expect(live.locator('.crystalarium-live-guide')).toBeVisible();
    await expect(live.locator('[data-crystalarium-action="well-low"]')).toBeEnabled();
    const positions = await live.evaluate((root) => {
      const garden = root.querySelector<HTMLElement>('.crystalarium-live-garden');
      const orders = root.querySelector<HTMLElement>('.crystalarium-live-orders');
      const guide = root.querySelector<HTMLElement>('.crystalarium-live-guide');
      const card = root.querySelector<HTMLElement>('.crystalarium-live-order-card');
      if (!garden || !orders || !guide || !card) throw new Error('C23B guide geometry missing');
      return {
        gardenBottom: garden.getBoundingClientRect().bottom,
        ordersTop: orders.getBoundingClientRect().top,
        guideBottom: guide.getBoundingClientRect().bottom,
        cardBottom: card.getBoundingClientRect().bottom,
        viewportHeight: innerHeight,
      };
    });
    expect(positions.ordersTop).toBeGreaterThan(positions.gardenBottom);
    expect(positions.guideBottom).toBeLessThan(positions.viewportHeight);
    expect(positions.cardBottom).toBeLessThanOrEqual(positions.viewportHeight);
    await live.locator('[data-crystalarium-action="well-low"]').tap();
    await expect(live.locator('.crystalarium-live-guide')).toContainText('2 of 5');
  });
});

test.describe('C23A one/two/three-goal cards expand without shrinking their artwork', () => {
  for (const width of [900, 1024, 1440]) {
    for (const completed of [0, 6, 8]) {
      const goalCount = completed === 0 ? 1 : completed === 6 ? 2 : 3;
      test(`${goalCount} goal card at ${width}px retains its proportional width and full-sized pictures`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: width === 900 ? 700 : 900 });
        await enterResonanceGarden(page, false, true, {
          ...createCrystalariumFullState(),
          completed,
        });
        const selector =
          completed === 0
            ? ':not(.has-two-goals):not(.has-three-goals)'
            : completed === 6
              ? '.has-two-goals'
              : '.has-three-goals';
        const card = page.locator('.crystalarium-live-order-card' + selector).first();
        await expect(card).toBeVisible();
        const sizes = await card.evaluate((element) => {
          const images = Array.from(element.querySelectorAll('.crystalarium-live-goal img')).map(
            (img) => img.getBoundingClientRect(),
          );
          const title = element.querySelector('strong')!.getBoundingClientRect();
          const status = element.querySelector('em')!.getBoundingClientRect();
          return {
            width: element.getBoundingClientRect().width,
            goalsLayout: getComputedStyle(element.querySelector('.crystalarium-live-goals')!)
              .display,
            images: images.map((img) => ({ width: img.width, height: img.height })),
            firstTop: Math.min(...images.map((img) => img.top)),
            lastBottom: Math.max(...images.map((img) => img.bottom)),
            titleBottom: title.bottom,
            statusTop: status.top,
          };
        });
        expect(sizes.images).toHaveLength(goalCount);
        expect(sizes.goalsLayout).toBe('flex');
        // One crystal takes a compact tile, two a medium tile, three a wide
        // tile. Responsive clamp allows the cards to grow, not their art to shrink.
        expect(sizes.width).toBeGreaterThanOrEqual(
          goalCount === 1 ? 195 : goalCount === 2 ? 279 : 369,
        );
        expect(sizes.width).toBeLessThanOrEqual(
          goalCount === 1 ? 231 : goalCount === 2 ? 331 : 421,
        );
        for (const img of sizes.images) {
          expect(img.width).toBeGreaterThanOrEqual(72);
          expect(img.height).toBeGreaterThanOrEqual(77);
        }
        expect(sizes.firstTop).toBeGreaterThan(sizes.titleBottom);
        expect(sizes.statusTop).toBeGreaterThan(sizes.lastBottom);
      });
    }
  }
});

test.describe('C22 one held crystal drag advances Pick up and merges without another tap', () => {
  test.use({ hasTouch: true });

  for (const surface of ['illustrated desktop', 'native portrait'] as const) {
    test(`preserves pointer capture across the instruction change on ${surface}`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      const portrait = surface === 'native portrait';
      await page.setViewportSize(
        portrait ? { width: 390, height: 844 } : { width: 1280, height: 720 },
      );
      await enterResonanceGarden(page, true, !portrait);
      const root = page.locator(
        portrait ? '[data-crystalarium-portrait="true"]' : '[data-crystalarium-live="true"]',
      );
      const guide = root.locator(
        portrait ? '.crystalarium-portrait-guide' : '.crystalarium-live-guide',
      );
      await root
        .locator(
          portrait ? '[data-crystalarium-action="grow"]' : '[data-crystalarium-action="well-low"]',
        )
        .click();
      await expect(guide).toContainText('2 of 5');
      const source = root.locator('[data-crystalarium-cell="2"]');
      const target = root.locator('[data-crystalarium-cell="0"]');
      await expect(source).toBeEnabled();
      await expect(target).toBeDisabled();
      const start = await source.boundingBox();
      const end = await target.boundingBox();
      if (!start || !end) throw new Error('The first crystal pair must remain visible');
      const x = start.x + start.width / 2;
      const y = start.y + start.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 16, y + 10, { steps: 3 });
      await expect(guide).toContainText('3 of 5');
      await expect(target).toBeEnabled();
      await expect(target).toHaveClass(/is-guide-focus/);
      await expect(page.locator('.crystalarium-drag-ghost')).toBeVisible();
      await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, {
        steps: 4,
      });
      await page.mouse.up();
      await expect(guide).toContainText('4 of 5');
      await expect(page.locator('.crystalarium-drag-ghost')).toHaveCount(0);
      await expect(root.locator('[data-crystalarium-goal-preview="true"]')).toBeVisible();
      expect(
        await page.evaluate(
          (key) => JSON.parse(localStorage.getItem(key) ?? '{}').merges,
          SANDBOX_KEY,
        ),
      ).toBe(1);
    });
  }
});

test('C22 cancelling a held tutorial crystal returns to Pick up without saving', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await enterResonanceGarden(page, true, true);
  const root = page.locator('[data-crystalarium-live="true"]');
  await root.locator('[data-crystalarium-action="well-low"]').click();
  const guide = root.locator('.crystalarium-live-guide');
  const source = root.locator('[data-crystalarium-cell="2"]');
  const bounds = await source.boundingBox();
  if (!bounds) throw new Error('Teaching crystal missing');
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  const saved = await page.evaluate((key) => localStorage.getItem(key), SANDBOX_KEY);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y + 20, { steps: 3 });
  await expect(guide).toContainText('3 of 5');
  await page.mouse.move(3, 3);
  await page.mouse.up();
  await expect(guide).toContainText('2 of 5');
  await expect(root.locator('[data-crystalarium-cell="0"]')).toBeDisabled();
  expect(await page.evaluate((key) => localStorage.getItem(key), SANDBOX_KEY)).toBe(saved);
});

test('C22 pictured goal survives sound and keyboard continuation', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 560 });
  await enterResonanceGarden(page, true, true);
  const live = page.locator('[data-crystalarium-live="true"]');
  await live.locator('[data-crystalarium-action="well-low"]').click();
  await live.locator('.crystalarium-live-cell.is-guide-focus').click();
  await live.locator('.crystalarium-live-cell.is-guide-focus').click();
  const goal = live.locator('[data-crystalarium-goal-preview="true"]');
  const offer = live.locator('[data-crystalarium-action="offer"]');
  await expect(goal).toBeVisible();
  await expect(offer).toBeDisabled();
  await live.locator('[data-crystalarium-action="sound"]').click();
  await expect(goal).toBeVisible();
  await expect(offer).toBeDisabled();
  const continueButton = live.locator('[data-crystalarium-action="goal-continue"]');
  await continueButton.focus();
  await page.keyboard.press('Enter');
  await expect(offer).toBeEnabled();
  await expect(offer).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(live.locator('.crystalarium-live-guide')).toHaveCount(0);
});

test('C21 first lesson remains playable without a blocking overlay', async ({ page }) => {
  await page.setViewportSize({ width: 1819, height: 792 });
  await enterResonanceGarden(page, true, true);
  const live = page.locator('[data-crystalarium-live="true"]');
  const guide = live.locator('.crystalarium-live-guide');
  const grow = live.locator('[data-crystalarium-action="well-low"]');
  await expect(guide).toBeVisible();
  await expect(guide).toContainText('1 of 5');
  await expect(grow).toBeEnabled();
  await expect(grow).toHaveAttribute('data-crystalarium-guide-target', 'true');
  await expect(live.locator('[data-crystalarium-action="grow"]')).toHaveCount(0);
  await expect(
    live.locator('.crystalarium-live-tools [data-crystalarium-action="grow"]'),
  ).toHaveCount(0);
  await expect(live.locator('[data-crystalarium-action="storage"]')).toBeDisabled();
  const initial = await live.evaluate((root) => {
    const board = root.querySelector<HTMLElement>('.crystalarium-live-board-viewport');
    const frame = root.querySelector<HTMLElement>('.crystalarium-live-frame');
    const grid = root.querySelector<HTMLElement>('.crystalarium-live-grid');
    if (!board || !frame || !grid) throw new Error('Missing illustrated board');
    const a = frame.getBoundingClientRect();
    const b = grid.getBoundingClientRect();
    return {
      boardOverflowX: board.scrollWidth - board.clientWidth,
      boardOverflowY: board.scrollHeight - board.clientHeight,
      overflowMode: getComputedStyle(board).overflow,
      insideFrame: b.left >= a.left && b.right <= a.right && b.top >= a.top && b.bottom <= a.bottom,
      guidePosition: getComputedStyle(root.querySelector('.crystalarium-live-guide')!).position,
    };
  });
  expect(initial.boardOverflowX).toBeLessThanOrEqual(1);
  expect(initial.boardOverflowY).toBeLessThanOrEqual(1);
  expect(initial.overflowMode).toBe('hidden');
  expect(initial.insideFrame).toBe(true);
  expect(initial.guidePosition).not.toBe('absolute');
  await expect(live.locator('.crystalarium-live-orders > .crystalarium-live-guide')).toBeVisible();
  const artwork = await live.evaluate((root) => {
    const background = getComputedStyle(root).backgroundImage;
    const skip = root.querySelector<HTMLElement>('[data-crystalarium-action="skip-guide"]');
    if (!skip) throw new Error('Skip guide must stay visible');
    const style = getComputedStyle(skip);
    return { background, skipColour: style.color, skipBackground: style.backgroundColor };
  });
  expect(artwork.background).toContain('garden-desktop-approved-1920x1080.webp');
  expect(artwork.background).not.toContain('linear-gradient');
  expect(artwork.skipColour).toBe('rgb(255, 244, 203)');
  expect(artwork.skipBackground).toBe('rgb(25, 70, 106)');

  await grow.click();
  await expect(guide).toContainText('2 of 5');
  // The policy chooses the correct pair from the saved board, not fixed indices.
  await expect(live.locator('.crystalarium-live-cell.is-guide-focus')).toHaveCount(1);
  await live.locator('.crystalarium-live-cell.is-guide-focus').click();
  await expect(guide).toContainText('3 of 5');
  await live.locator('.crystalarium-live-cell.is-guide-focus').click();
  await expect(guide).toContainText('4 of 5');
  await expect(live.locator('[data-crystalarium-action="inspect-goal"]')).toHaveCount(0);
  const offer = live.locator('[data-crystalarium-action="offer"]');
  await expect(offer).toBeDisabled();
  await expect(live.locator('[data-crystalarium-goal-preview="true"]')).toBeVisible();
  await live.locator('[data-crystalarium-action="goal-continue"]').click();
  await expect(guide).toContainText('5 of 5');
  await expect(offer).toBeEnabled();
  await expect(offer).toBeFocused();
  await offer.click();
  await expect(guide).toHaveCount(0);
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SANDBOX_KEY,
  );
  expect(saved.completed).toBe(1);
});

test('C21 zoomed desktop scales the 42-socket board with no internal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 560 });
  await enterResonanceGarden(page, true, true);
  const live = page.locator('[data-crystalarium-live="true"]');
  await expect(live).toBeVisible();
  const geometry = await live.evaluate((root) => {
    const board = root.querySelector<HTMLElement>('.crystalarium-live-board-viewport');
    const frame = root.querySelector<HTMLElement>('.crystalarium-live-frame');
    if (!board || !frame) throw new Error('Missing board');
    const br = board.getBoundingClientRect();
    const fr = frame.getBoundingClientRect();
    return {
      overflowX: board.scrollWidth - board.clientWidth,
      overflowY: board.scrollHeight - board.clientHeight,
      displayOverflow: getComputedStyle(board).overflow,
      frameInside:
        fr.left >= br.left - 1 &&
        fr.right <= br.right + 1 &&
        fr.top >= br.top - 1 &&
        fr.bottom <= br.bottom + 1,
      socketCount: root.querySelectorAll('[data-crystalarium-cell]').length,
      documentOverflow: document.documentElement.scrollHeight - innerHeight,
      socketAspects: Array.from(
        root.querySelectorAll<HTMLElement>('.crystalarium-live-cell'),
        (cell) => {
          const rect = cell.getBoundingClientRect();
          return rect.width / rect.height;
        },
      ),
    };
  });
  expect(geometry.socketAspects).toHaveLength(42);
  for (const ratio of geometry.socketAspects) {
    expect(ratio).toBeGreaterThan(0.7);
    expect(ratio).toBeLessThan(0.92);
  }
  expect(geometry.overflowX).toBeLessThanOrEqual(1);
  expect(geometry.overflowY).toBeLessThanOrEqual(1);
  expect(geometry.displayOverflow).toBe('hidden');
  expect(geometry.frameInside).toBe(true);
  expect(geometry.socketCount).toBe(42);
  expect(geometry.documentOverflow).toBeLessThanOrEqual(1);
  await live.locator('[data-crystalarium-action="well-low"]').click();
  await expect(live.locator('.crystalarium-live-guide')).toContainText('2 of 5');
});

test('C21 tutorial sits alongside orders and never reduces crystal board height', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1819, height: 792 });
  await enterResonanceGarden(page, true, true);
  const live = page.locator('[data-crystalarium-live="true"]');
  const frame = live.locator('.crystalarium-live-frame');
  const guide = live.locator('.crystalarium-live-orders > .crystalarium-live-guide');
  await expect(guide).toBeVisible();
  const initialHeight = (await frame.boundingBox())?.height ?? 0;
  await guide.locator('[data-crystalarium-action="skip-guide"]').click();
  await expect(guide).toHaveCount(0);
  const afterHeight = (await frame.boundingBox())?.height ?? 0;
  expect(initialHeight).toBeGreaterThan(400);
  expect(Math.abs(afterHeight - initialHeight)).toBeLessThanOrEqual(2);
  await expect(live.locator('[data-crystalarium-cell]')).toHaveCount(42);
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight - innerHeight),
  ).toBeLessThanOrEqual(1);
});

test('C21 unadorned board keeps every crystal socket clickable', async ({ page }) => {
  await page.setViewportSize({ width: 1819, height: 792 });
  await enterResonanceGarden(page, false, true);
  const live = page.locator('[data-crystalarium-live="true"]');
  const result = await live.evaluate((root) => {
    const frame = root.querySelector<HTMLElement>('.crystalarium-live-frame');
    const cells = Array.from(root.querySelectorAll<HTMLElement>('.crystalarium-live-cell'));
    if (!frame || cells.length !== 42) throw new Error('Missing board or sockets');
    return {
      noDecorativeOverlay: !frame.querySelector('.crystalarium-live-frame-ornaments'),
      allSocketsTargetable: cells.every((cell) => {
        const bounds = cell.getBoundingClientRect();
        const target = document.elementFromPoint(
          bounds.x + bounds.width / 2,
          bounds.y + bounds.height / 2,
        );
        return target === cell || cell.contains(target);
      }),
      frameRatio: (() => {
        const bounds = frame.getBoundingClientRect();
        return bounds.width / bounds.height;
      })(),
    };
  });
  expect(result.noDecorativeOverlay).toBe(true);
  expect(result.allSocketsTargetable).toBe(true);
  expect(result.frameRatio).toBeCloseTo(0.92, 1);
});

test('C23A clean 7x6 crystal frame coexists with simple wide order tiles', async ({ page }) => {
  await page.setViewportSize({ width: 1819, height: 792 });
  await enterResonanceGarden(page, false, true);
  const live = page.locator('[data-crystalarium-live="true"]');
  const geometry = await live.evaluate((root) => {
    const frame = root.querySelector<HTMLElement>('.crystalarium-live-frame');
    const cells = root.querySelector<HTMLElement>('.crystalarium-live-grid');
    const garden = root.querySelector<HTMLElement>('.crystalarium-live-garden');
    const card = root.querySelector<HTMLElement>('.crystalarium-live-order-card');
    const wells = Array.from(root.querySelectorAll<HTMLElement>('.crystalarium-live-well'));
    const tools = root.querySelector<HTMLElement>('.crystalarium-live-tools');
    if (!frame || !garden || !cells || !card || !tools) {
      throw new Error('Missing Crystalarium components');
    }
    const a = frame.getBoundingClientRect();
    const b = cells.getBoundingClientRect();
    return {
      socketCount: cells.children.length,
      gridInsetLeft: b.left - a.left,
      gridInsetRight: a.right - b.right,
      gridInsetTop: b.top - a.top,
      gridInsetBottom: a.bottom - b.bottom,
      frameWidth: a.width,
      frameHeight: a.height,
      gardenWidth: garden.getBoundingClientRect().width,
      gridWidth: b.width,
      frameBorder: getComputedStyle(frame).borderTopWidth,
      illustratedFrameCount: root.querySelectorAll('.crystalarium-live-frame-art').length,
      gardenBorder: getComputedStyle(garden).borderTopWidth,
      guideGrowsFromWell: wells.some((well) => well.dataset.crystalariumAction === 'well-low'),
      noExtraGrow: !tools.querySelector('[data-crystalarium-action="grow"]'),
      cardArt: getComputedStyle(card).backgroundImage,
      cardAspect: card.getBoundingClientRect().width / card.getBoundingClientRect().height,
      socketAspects: Array.from(cells.children, (cell) => {
        const rect = cell.getBoundingClientRect();
        return rect.width / rect.height;
      }),
    };
  });
  expect(geometry.socketCount).toBe(42);
  for (const inset of [
    geometry.gridInsetLeft,
    geometry.gridInsetRight,
    geometry.gridInsetTop,
    geometry.gridInsetBottom,
  ]) {
    expect(inset).toBeGreaterThanOrEqual(11);
    expect(inset).toBeLessThanOrEqual(19);
  }
  expect(geometry.frameWidth).toBeGreaterThan(0);
  expect(geometry.frameHeight).toBeGreaterThan(0);
  expect(geometry.frameWidth / geometry.frameHeight).toBeCloseTo(0.92, 1);
  expect(geometry.frameBorder).toBe('3px');
  expect(geometry.illustratedFrameCount).toBe(0);
  expect(geometry.gridWidth / geometry.gardenWidth).toBeGreaterThan(0.48);
  expect(geometry.socketAspects).toHaveLength(42);
  for (const ratio of geometry.socketAspects) {
    expect(ratio).toBeGreaterThan(0.7);
    expect(ratio).toBeLessThan(0.92);
  }
  expect(geometry.frameWidth / geometry.gardenWidth).toBeGreaterThan(0.5);
  expect(geometry.gardenBorder).toBe('0px');
  expect(geometry.guideGrowsFromWell).toBe(true);
  expect(geometry.noExtraGrow).toBe(true);
  // C23A deliberately retired ornate 512:704 order parchment in favour
  // of a wide, readable goal-first panel with a calm gradient background.
  expect(geometry.cardArt).toContain('linear-gradient(');
  expect(geometry.cardArt).not.toContain('order-card-clean.svg');
  expect(geometry.cardAspect).toBeGreaterThan(0.85);
});

test('C20 Gate D preview compares capacities and dry recovery without touching saves', async ({
  page,
}) => {
  await page.goto('/design-previews/crystalarium-c20-potion-balance.html');
  await expect(
    page.getByRole('heading', { name: 'Growth Potion · C20 balancing study' }),
  ).toBeVisible();
  await page.evaluate(() => localStorage.setItem('crystalarium-c20-guard', 'unchanged'));
  await page.locator('[data-capacity="150"]').click();
  await expect(page.locator('#balance')).toHaveText('150 / 150');
  await page.locator('#empty').click();
  await expect(page.locator('#balance')).toHaveText('0 / 150');
  await page.locator('[data-step="basic"]').click();
  await expect(page.locator('#balance')).toHaveText('0 / 150');
  await page.locator('[data-step="refill"]').click();
  await expect(page.locator('#balance')).toHaveText('25 / 150');
  await page.locator('input[value="free-basic-at-zero"]').check();
  await expect(page.locator('[data-step="refill"]')).toBeHidden();
  // Alternative rewards must affect the preview only, not the game's saves.
  await page.locator('input[name="rewards"][value="merge-only"]').check();
  await expect(page.locator('#merge-reward')).toContainText('(+1)');
  await expect(page.locator('#offer-reward')).toContainText('(+0)');
  await page.locator('#empty').click();
  await page.locator('[data-step="offer"]').click();
  await expect(page.locator('#balance')).toHaveText('0 / 150');
  await page.locator('[data-step="merge"]').click();
  await expect(page.locator('#balance')).toHaveText('1 / 150');
  await page.locator('input[name="rewards"][value="offer-only"]').check();
  await expect(page.locator('#merge-reward')).toContainText('(+0)');
  await expect(page.locator('#offer-reward')).toContainText('(+3)');
  await page.locator('[data-step="offer"]').click();
  await expect(page.locator('#balance')).toHaveText('4 / 150');
  await page.locator('#empty').click();
  await page.locator('[data-step="basic"]').click();
  await expect(page.locator('#balance')).toHaveText('0 / 150');
  await page.locator('[data-step="refined"]').click();
  await expect(page.locator('#balance')).toHaveText('0 / 150');
  const retained = await page.evaluate(() => ({
    sentinel: localStorage.getItem('crystalarium-c20-guard'),
    sandbox: localStorage.getItem('unicorn-valley:just-games:crystalarium:v1'),
    world: localStorage.getItem('unicorn-valley.save'),
  }));
  expect(retained).toEqual({ sentinel: 'unchanged', sandbox: null, world: null });
});

test('C20 approved live potion: spend, reject dry growth, refill and reward a real merge', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const baseline = readCrystalariumPotion(createCrystalariumFullState());
  if (!baseline) throw new Error('Cannot initialise C20 potion state');
  await enterResonanceGarden(page, false, true, { ...baseline, potion: 1 });
  const live = page.locator('[data-crystalarium-live="true"]');
  const count = live.locator('.crystalarium-live-potion-count');
  await expect(count).toHaveText('1 / 100');
  await live.locator('[data-crystalarium-action="well-low"]').click();
  await expect(count).toHaveText('0 / 100');
  const spent = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SANDBOX_KEY,
  );
  expect(spent.version).toBe(4);
  expect(spent.cells.filter(Boolean)).toHaveLength(3);
  expect(spent.potion).toBe(0);
  // A rejected action cannot spend potion, add crystals or claim a save.
  await live.locator('[data-crystalarium-action="well-low"]').click();
  await expect(count).toHaveText('0 / 100');
  const blocked = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SANDBOX_KEY,
  );
  expect(blocked).toEqual(spent);
  await live.locator('[data-crystalarium-action="potion-refill"]').click();
  await expect(count).toHaveText('25 / 100');
  await live.locator('[data-crystalarium-action="well-low"]').click();
  await expect(count).toHaveText('24 / 100');
  const from = await live.locator('[data-crystalarium-cell="0"]').boundingBox();
  const to = await live.locator('[data-crystalarium-cell="1"]').boundingBox();
  if (!from || !to) throw new Error('C20 needs real occupied board targets for its merge reward');
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(count).toHaveText('25 / 100');
  const merged = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SANDBOX_KEY,
  );
  expect(merged.version).toBe(4);
  expect(merged.potion).toBe(25);
  expect(merged.merges).toBe(1);
  expect(merged.cells[1]).toMatchObject({ tier: 1 });
});

test('C20 Brook Wash refunds 1 Growth Potion drop only on confirmed saved removal', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const seed = readCrystalariumPotion(createCrystalariumFullState());
  if (!seed) throw new Error('C20 refund seed migration failed');
  await enterResonanceGarden(page, false, true, { ...seed, potion: 23 });
  const live = page.locator('[data-crystalarium-live="true"]');
  const count = live.locator('.crystalarium-live-potion-count');
  const crystal = live.locator('[data-crystalarium-cell="0"]');
  const wash = live.locator('[data-crystalarium-action="wash"]');
  await expect(count).toHaveText('23 / 100');
  await expect(wash).toHaveText('Brook Wash');
  await crystal.click();
  await wash.click();
  // The first tap arms the confirmation; neither the crystal nor potion has changed.
  await expect(wash).toHaveText('Confirm wash');
  await expect(wash).toHaveAccessibleName('Confirm wash');
  await expect(live.getByRole('status')).toContainText('Choose Confirm wash');
  await expect(count).toHaveText('23 / 100');
  const before = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SANDBOX_KEY,
  );
  expect(before.cells[0]).not.toBeNull();
  expect(before.washes).toBe(0);
  // Deselecting the crystal cancels without persisting a change.
  await crystal.click();
  await expect(wash).toHaveText('Brook Wash');
  await expect(count).toHaveText('23 / 100');
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SANDBOX_KEY),
  ).toEqual(before);
  await crystal.click();
  await wash.click();
  await expect(wash).toHaveText('Confirm wash');
  await wash.click();
  await expect(wash).toHaveText('Brook Wash');
  await expect(count).toHaveText('24 / 100');
  const after = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SANDBOX_KEY,
  );
  expect(after.version).toBe(4);
  expect(after.potion).toBe(24);
  expect(after.cells[0]).toBeNull();
  expect(after.washes).toBe(1);
  await expect(live).toContainText('returned 1 Growth Potion drop');
  // Repeating the action without a selected crystal cannot credit another drop.
  await wash.click();
  await expect(count).toHaveText('24 / 100');
  const noDuplicate = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
    SANDBOX_KEY,
  );
  expect(noDuplicate).toEqual(after);
});

test.describe('C20 approved mobile potion recovery', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test('keeps free Brook Spring visible and restores basic growth from zero', async ({ page }) => {
    test.setTimeout(90_000);
    const seed = readCrystalariumPotion(createCrystalariumFullState());
    if (!seed) throw new Error('C20 portrait seed migration failed');
    await enterResonanceGarden(page, false, false, { ...seed, potion: 0 });
    const portrait = page.locator('[data-crystalarium-portrait="true"]');
    await expect(portrait.locator('.crystalarium-portrait-potion')).toContainText('0 / 100');
    await portrait.locator('[data-crystalarium-action="potion-refill"]').click();
    await expect(portrait.locator('.crystalarium-portrait-potion')).toContainText('25 / 100');
    await portrait.locator('[data-crystalarium-action="well-low"]').click();
    await expect(portrait.locator('.crystalarium-portrait-potion')).toContainText('24 / 100');
    const saved = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? '{}'),
      SANDBOX_KEY,
    );
    expect(saved.version).toBe(4);
    expect(saved.potion).toBe(24);
    expect(saved.cells.filter(Boolean)).toHaveLength(3);
  });
});

test.describe('C24 fresh extended touch recovery', () => {
  test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true });

  test('three real orders and a reload during a held drag preserve the fresh sandbox', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'CDP touchscreen input is Chromium-specific');
    test.setTimeout(150_000);
    const root = page.locator('[data-crystalarium-live="true"]');
    const cell = (index: number) => root.locator('[data-crystalarium-cell="' + index + '"]');
    const grow = root.locator('[data-crystalarium-action="well-low"]');
    const card = (name: string) =>
      root.locator('.crystalarium-live-order-card').filter({ hasText: name });
    const readSave = () =>
      page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key) ?? '{}') as ReturnType<
            typeof createCrystalariumFullState
          >,
        SANDBOX_KEY,
      );
    const openGarden = async () => {
      await waitForScene(page, 'TitleScene');
      await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
      await waitForScene(page, 'JustGamesScene');
      await clickNamedObject(page, 'JustGamesScene', 'just-games-card:crystalarium');
      await clickNamedObject(page, 'JustGamesScene', 'just-games-variant:resonance-patterns');
      await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
      await waitForNamedObject(page, 'CrystalariumActivityScene', 'crystalarium-full-cell:0');
      await expect(root).toBeVisible();
    };
    const touchDrag = async (from: number, to: number, release = true) => {
      await cell(from).scrollIntoViewIfNeeded();
      const a = await cell(from).boundingBox();
      const b = await cell(to).boundingBox();
      if (!a || !b) throw new Error('Crystal pair must be visible');
      const start = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
      const finish = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      const cd = await page.context().newCDPSession(page);
      await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
      for (let i = 1; i <= 8; i += 1) {
        await cd.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [
            {
              x: start.x + ((finish.x - start.x) * i) / 8,
              y: start.y + ((finish.y - start.y) * i) / 8,
            },
          ],
        });
      }
      await expect(page.locator('.crystalarium-drag-ghost')).toBeVisible();
      if (release) {
        await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await expect(page.locator('.crystalarium-drag-ghost')).toHaveCount(0);
        await cd.detach();
      }
      return cd;
    };
    const lowSlots = async (tier: number) =>
      (await readSave()).cells.flatMap((piece, index) =>
        piece?.family === 'low' && piece.tier === tier ? [index] : [],
      );
    const makeTierOne = async () => {
      for (let i = 0; i < 2 && (await lowSlots(0)).length < 2; i += 1) {
        const count = (await lowSlots(0)).length;
        await grow.tap();
        await expect.poll(async () => (await lowSlots(0)).length).toBe(count + 1);
      }
      const [a, b] = await lowSlots(0);
      const mergesBefore = (await readSave()).merges;
      await touchDrag(a, b);
      await expect.poll(async () => (await readSave()).merges).toBe(mergesBefore + 1);
    };
    // No save seeding, no init script that clears on reload, no guide-skip flag.
    await openDiagnostics(page, '/?diagnostics=1&crystalariumLiveArt=1');
    expect(await page.evaluate((key) => localStorage.getItem(key), SANDBOX_KEY)).toBeNull();
    await openGarden();
    await expect(root.locator('.crystalarium-live-guide')).toContainText('1 of 5');
    await grow.tap();
    await touchDrag(2, 0);
    await expect(root.locator('.crystalarium-live-guide')).toContainText('4 of 5');
    await root.locator('[data-crystalarium-action="goal-continue"]').tap();
    await expect(card('First Hum')).toBeEnabled();
    await card('First Hum').tap();
    await expect.poll(async () => (await readSave()).completed).toBe(1);

    await makeTierOne();
    await makeTierOne();
    await expect(card('Double Echo')).toBeEnabled();
    await card('Double Echo').tap();
    await expect.poll(async () => (await readSave()).completed).toBe(2);

    await makeTierOne();
    await makeTierOne();
    const [first, second] = await lowSlots(1);
    const before = await readSave();
    const held = await touchDrag(first, second, false);
    expect(await readSave()).toEqual(before);
    await page.reload();
    // Reload abandons the drag; there is no committed drop to replay.
    await held
      .send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
      .catch(() => {});
    await held.detach().catch(() => {});
    await openGarden();
    expect(await readSave()).toEqual(before);
    await expect(page.locator('.crystalarium-drag-ghost')).toHaveCount(0);
    await touchDrag(first, second);
    await expect(card('Clearer Tone')).toBeEnabled();
    await card('Clearer Tone').tap();
    const after = await readSave();
    expect(after.completedPatternIds).toEqual([
      'crystalarium:1-1',
      'crystalarium:1-2',
      'crystalarium:1-3',
    ]);
    expect(after.completed).toBe(3);
    expect(await page.evaluate(() => localStorage.getItem('unicorn-valley.save'))).toBeNull();
    await root.locator('[data-crystalarium-action="exit"]').tap();
    await waitForScene(page, 'JustGamesScene');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await expect(root).toBeVisible();
    expect(await readSave()).toEqual(after);
  });

  test('C24 advanced legacy board migrates on a valid action and keeps storage and orders', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const seed = createCrystalariumFullState();
    const cells = Array.from({ length: 42 }, () => ({ family: 'low' as const, tier: 0 as const }));
    const advancedCells: ReturnType<typeof createCrystalariumFullState>['cells'] = [
      { family: 'low', tier: 1 },
      { family: 'bright', tier: 1 },
      { family: 'bell', tier: 1 },
      ...cells.slice(3),
    ];
    const shelf = [
      { family: 'low' as const, tier: 3 as const },
      { family: 'bright' as const, tier: 3 as const },
      { family: 'bell' as const, tier: 2 as const },
      { family: 'low' as const, tier: 4 as const },
    ];
    const legacy = { ...seed, completed: 30, cells: advancedCells, shelf };
    await enterResonanceGarden(page, false, true, legacy);
    const live = page.locator('[data-crystalarium-live="true"]');
    const action = (name: string) => live.locator('[data-crystalarium-action="' + name + '"]');
    const cell = (index: number) => live.locator('[data-crystalarium-cell="' + index + '"]');
    const read = () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), SANDBOX_KEY);
    // Opening and a blocked growth action must not rewrite valid old data.
    expect(await read()).toEqual(legacy);
    await action('well-low').tap();
    expect(await read()).toEqual(legacy);
    await action('harmony').tap();
    const migrated = await read();
    expect(migrated.version).toBe(4);
    expect(migrated.completed).toBe(30);
    expect(migrated.completedPatternIds).toHaveLength(30);
    expect(migrated.shelf).toHaveLength(12);
    expect(migrated.shelf.slice(0, 4)).toEqual(shelf);
    expect(migrated.harmonies).toBe(1);
    expect(migrated.cells.slice(0, 3)).toEqual([null, null, null]);

    await cell(3).tap();
    await action('polish').tap();
    const polished = await read();
    expect(polished.harmonies).toBe(0);
    expect(polished.cells[3]).toEqual({ family: 'low', tier: 1 });
    await action('well-bright').tap();
    await action('well-bell').tap();
    const grown = await read();
    expect(grown.cells[0]).toEqual({ family: 'bright', tier: 0 });
    expect(grown.cells[1]).toEqual({ family: 'bell', tier: 0 });
    expect(grown.potion).toBe(98);
    await cell(4).tap();
    await action('wash').tap();
    await expect(action('wash')).toHaveText('Confirm wash');
    expect(await read()).toEqual(grown);
    await action('wash').tap();
    const washed = await read();
    expect(washed.cells[4]).toBeNull();
    expect(washed.potion).toBe(99);
    expect(washed.completedPatternIds).toEqual(migrated.completedPatternIds);
    expect(washed.shelf.slice(0, 4)).toEqual(shelf);
    await action('storage').tap();
    const storage = page.getByRole('dialog', { name: 'Storage Chamber' });
    await expect(storage.locator('.crystalarium-live-storage-slot')).toHaveCount(12);
    await storage.getByRole('button', { name: 'Close Storage' }).tap();
    await expect(storage).toHaveCount(0);
    await action('exit').tap();
    await waitForScene(page, 'JustGamesScene');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await expect(live).toBeVisible();
    expect(await read()).toEqual(washed);
    expect(await page.evaluate(() => localStorage.getItem('unicorn-valley.save'))).toBeNull();
  });
});

test('SOUND-08 Crystalarium effects follow accepted saves, not rejected/armed actions, and respect local and global mute', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    const clips: HTMLAudioElement[] = [];
    const native = window.Audio;
    window.Audio = new Proxy(native, {
      construct(target, args) {
        const e = Reflect.construct(target, args) as HTMLAudioElement;
        clips.push(e);
        return e;
      },
    });
    (window as typeof window & { __crystalSfx?: HTMLAudioElement[] }).__crystalSfx = clips;
  });
  const seed = readCrystalariumPotion(createCrystalariumFullState());
  if (!seed) throw new Error('Cannot initialise potion state');
  await enterResonanceGarden(page, false, true, { ...seed, potion: 1 });
  const live = page.locator('[data-crystalarium-live="true"]');
  const count = live.locator('.crystalarium-live-potion-count');
  const grow = live.locator('[data-crystalarium-action="well-low"]');
  const refill = live.locator('[data-crystalarium-action="potion-refill"]');
  const wash = live.locator('[data-crystalarium-action="wash"]');
  const cell = live.locator('[data-crystalarium-cell="0"]');
  const observed = (cue: string) =>
    page.evaluate((name) => {
      const clips =
        (window as typeof window & { __crystalSfx?: HTMLAudioElement[] }).__crystalSfx ?? [];
      return clips.filter((x) => x.src.endsWith('/audio/sfx/activities/' + name + '.mp3')).length;
    }, cue);
  const assertAudible = (cue: string) =>
    page.waitForFunction((name) => {
      const clips =
        (window as typeof window & { __crystalSfx?: HTMLAudioElement[] }).__crystalSfx ?? [];
      return clips.some(
        (x) => x.src.endsWith('/audio/sfx/activities/' + name + '.mp3') && x.currentTime > 0,
      );
    }, cue);
  await expect(count).toHaveText('1 / 100');
  await grow.click();
  await expect(count).toHaveText('0 / 100');
  await assertAudible('crystal-grow');
  expect(await observed('crystal-grow')).toBe(1);
  await grow.click();
  await expect(count).toHaveText('0 / 100');
  expect(await observed('crystal-grow')).toBe(1);
  await refill.click();
  await expect(count).toHaveText('25 / 100');
  await assertAudible('crystal-refill');
  await cell.click();
  await wash.click();
  await expect(wash).toHaveText('Confirm wash');
  expect(await observed('crystal-wash')).toBe(0);
  await wash.click();
  await expect(count).toHaveText('26 / 100');
  await assertAudible('crystal-wash');
  expect(await observed('crystal-wash')).toBe(1);
  await wash.click();
  expect(await observed('crystal-wash')).toBe(1);
  // Local quiet must not stop or change the save.
  await live.locator('[data-crystalarium-action="sound"]').click();
  await grow.click();
  await expect(count).toHaveText('25 / 100');
  expect(await observed('crystal-grow')).toBe(1);
  await live.locator('[data-crystalarium-action="sound"]').click();
  // Real global mute, still accepting the next action.
  const globalMute = page.getByRole('button', { name: 'Mute game audio' });
  // The full-screen crystal UI intentionally overlays chrome; keyboard activation is accessible.
  await globalMute.press('Space');
  await expect(globalMute).toHaveAttribute('aria-pressed', 'true');
  await grow.click();
  await expect(count).toHaveText('24 / 100');
  expect(await observed('crystal-grow')).toBe(1);
});
