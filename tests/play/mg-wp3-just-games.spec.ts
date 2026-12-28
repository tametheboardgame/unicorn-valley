import { expect, test, type Page } from '@playwright/test';
import {
  type BrowserDiagnosticSnapshot,
  clickNamedObject,
  getDiagnosticSnapshot,
  openDiagnostics,
  waitForNamedObject,
  waitForScene,
} from '../support/browserDiagnostics';

const SAVE_KEY = 'unicorn-valley.save';

async function movePointerToNamedObject(
  page: Page,
  sceneKey: string,
  objectName: string,
): Promise<void> {
  const snapshot = await getDiagnosticSnapshot(page);
  const object = snapshot.scenes
    .find((scene) => scene.key === sceneKey)
    ?.objects.find(
      (candidate) => candidate.name === objectName && candidate.visible && candidate.interactive,
    );
  if (!object) {
    throw new Error(`Interactive ${sceneKey}/${objectName} is not visible.`);
  }

  const bounds = await page.locator('canvas').boundingBox();
  if (!bounds) {
    throw new Error('Game canvas has no browser bounds.');
  }

  await page.mouse.move(
    bounds.x + (object.x / snapshot.width) * bounds.width,
    bounds.y + (object.y / snapshot.height) * bounds.height,
  );
}

const CATALOGUE_IDS = [
  'rainbow-run-racing',
  'rainbow-disc',
  'sunbeam-chess',
  'wobbly-cake',
  'firefly-lantern',
  'pond-leap',
  'crystalarium',
  'coral-beachcombing',
] as const;

test.describe('MG-WP3 Just Games catalogue', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => window.localStorage.clear());
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
  });

  test('opens from the title and exposes every catalogue-visible game without creating a save', async ({
    page,
  }) => {
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');

    for (const id of CATALOGUE_IDS) {
      await waitForNamedObject(page, 'JustGamesScene', `just-games-card:${id}`);
    }

    const snapshot = await getDiagnosticSnapshot(page);
    const cards =
      snapshot.scenes
        .find(({ key }) => key === 'JustGamesScene')
        ?.objects.filter(({ name, visible }) => visible && name.startsWith('just-games-card:')) ??
      [];
    expect(cards).toHaveLength(CATALOGUE_IDS.length);
    for (const card of cards) {
      expect(card.y - card.displayHeight / 2).toBeGreaterThan(150);
      expect(card.y + card.displayHeight / 2).toBeLessThan(668);
      expect(card.x + card.displayWidth / 2).toBeLessThan(610);
      for (const other of cards.filter(({ name }) => name !== card.name)) {
        const separated =
          Math.abs(card.x - other.x) >= (card.displayWidth + other.displayWidth) / 2 ||
          Math.abs(card.y - other.y) >= (card.displayHeight + other.displayHeight) / 2;
        expect(separated, card.name + ' and ' + other.name).toBe(true);
      }
    }

    const storedSave = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY);
    expect(storedSave).toBeNull();
  });

  test('click locks the selected game while hover remains preview-only', async ({ page }) => {
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');

    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:coral-beachcombing');

    const selectedTitle = () =>
      getDiagnosticSnapshot(page).then(
        (snapshot) =>
          snapshot.scenes
            .find((scene) => scene.key === 'JustGamesScene')
            ?.objects.find((object) => object.name === 'just-games-selected-title')?.text ?? null,
      );

    expect(await selectedTitle()).toBe('Coral Beachcombing');

    await movePointerToNamedObject(page, 'JustGamesScene', 'just-games-card:rainbow-run-racing');

    expect(await selectedTitle()).toBe('Coral Beachcombing');
  });

  test('race variants use a multi-row non-overlapping grid', async ({ page }) => {
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');

    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:rainbow-run-racing');

    const snapshot = await getDiagnosticSnapshot(page);
    const variants =
      snapshot.scenes
        .find((scene) => scene.key === 'JustGamesScene')
        ?.objects.filter((object) => object.name.startsWith('just-games-variant:race-course:')) ??
      [];

    expect(variants).toHaveLength(5);
    expect(new Set(variants.map((variant) => `${variant.x}:${variant.y}`)).size).toBe(5);

    const controls = snapshot.scenes.find(({ key }) => key === 'JustGamesScene')?.objects ?? [];
    const next = controls.find(({ name }) => name === 'just-games-variants-next');
    const play = controls.find(({ name }) => name === 'just-games-play');
    expect(next).toBeDefined();
    expect(play).toBeDefined();
    if (next && play) {
      for (const variant of variants) {
        expect(variant.y - variant.displayHeight / 2).toBeGreaterThan(
          next.y + next.displayHeight / 2,
        );
        expect(variant.y + variant.displayHeight / 2).toBeLessThan(play.y - play.displayHeight / 2);
      }
    }

    const rows = new Map<number, number>();
    for (const variant of variants) {
      rows.set(variant.y, (rows.get(variant.y) ?? 0) + 1);
    }

    expect(rows.size).toBe(3);
    expect(Math.max(...rows.values())).toBeLessThanOrEqual(2);
  });

  test('launches the Grand Final without an Adventure save and returns to Just Games', async ({
    page,
  }) => {
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-card:rainbow-run-racing');
    const variant = 'just-games-variant:race-course:valley-grand-final';
    for (let i = 0; i < 5; i++) {
      const objects =
        (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === 'JustGamesScene')
          ?.objects ?? [];
      if (objects.some(({ name, visible }) => name === variant && visible)) break;
      await clickNamedObject(page, 'JustGamesScene', 'just-games-variants-next');
    }
    await waitForNamedObject(page, 'JustGamesScene', variant);
    await clickNamedObject(page, 'JustGamesScene', variant);
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await waitForNamedObject(page, 'GrandFinalRaceScene', 'grand-final-discipline');
    await page.keyboard.press('Escape');
    await clickNamedObject(page, 'GrandFinalRaceScene', 'grand-final-leave');
    await waitForScene(page, 'JustGamesScene');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  });

  test('Escape from Just Games returns to the title', async ({ page }) => {
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');

    await page.keyboard.press('Escape');
    await waitForScene(page, 'TitleScene');
  });
});

test.describe('compact Just Games catalogue', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('opens a game in its own view and offers a clear way back to the catalogue', async ({
    page,
  }) => {
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
    await page.locator('[data-title-action="title-menu-just-games"]').tap();
    const menu = page.getByRole('region', { name: 'Just Games' });
    const race = menu.getByRole('button', { name: 'Rainbow Run Racing' });
    await expect(menu.getByRole('button', { name: 'Coral Beachcombing' })).toBeVisible();
    await race.tap();
    await expect(menu.getByRole('heading', { name: 'Rainbow Run Racing' })).toBeVisible();
    // The control group can contain one or two buttons. Check the rendered
    // bounds after rotation, including a long title on a narrow phone.
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [768, 1024],
      [320, 700],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      // Sample together on one frame after layout and ResizeObserver delivery.
      const problems = await menu.evaluate(async (root) => {
        await new Promise<void>((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        );
        const groups = document.querySelectorAll('.global-game-controls');
        if (groups.length !== 1) return ['Expected one live control group'];
        const group = groups[0].getBoundingClientRect();
        const errors: string[] = [];
        for (const selector of ['header h1', 'header button']) {
          const item = root.querySelector<HTMLElement>(selector);
          if (!item?.clientWidth) throw new Error('Missing ' + selector);
          const rect = item.getBoundingClientRect();
          if (rect.right > group.left && rect.top < group.bottom)
            errors.push(selector + ' overlaps controls');
          if (item.scrollWidth > item.clientWidth) errors.push(selector + ' overflows');
        }
        for (const button of [
          root.querySelector('header button'),
          groups[0].querySelector('.global-mute-button'),
          ...groups[0].querySelectorAll('.global-fullscreen-button:not([hidden])'),
        ]) {
          if (!button) throw new Error('Missing button');
          const box = button.getBoundingClientRect();
          if (
            !button.contains(
              document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
            )
          )
            errors.push(button.outerHTML.slice(0, 100) + ' obscured');
        }
        return errors;
      });
      expect(problems, 'Catalogue at ' + width).toEqual([]);
    }
    await expect(race).toBeHidden();
    const trail = menu.getByRole('button', { name: 'Crystal Lantern Trail' });
    await trail.tap();
    await expect(trail).toHaveAttribute('aria-pressed', 'true');
    const play = menu.getByRole('button', { name: 'Play', exact: true });
    await expect(play).toBeInViewport();
    expect((await play.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
    await trail.focus();
    await page.keyboard.press('Escape');
    await expect(race).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu.getByRole('heading', { name: 'Rainbow Run Racing' })).toBeVisible();
    await menu.getByRole('button', { name: '← Games' }).tap();
    await expect(race).toBeVisible();
    await expect(race).toBeFocused();
  });
});

test.describe('Coral touch replay', () => {
  test.use({ hasTouch: true });
  test('WP07B Coral practice can revisit a harder picture and ask for help without awarding a find', async ({
    page,
  }) => {
    const room = 'CoralBeachcombingActivityScene';
    await openDiagnostics(page);
    for (const [scene, name] of [
      ['TitleScene', 'title-menu-just-games'],
      ['JustGamesScene', 'just-games-card:coral-beachcombing'],
      ['JustGamesScene', 'just-games-play'],
    ] as const) {
      await waitForNamedObject(page, scene, name);
      await clickNamedObject(page, scene, name);
    }
    const press = async (name: string) => {
      // Read the visible interactive target and live canvas bounds together.
      // The serial wait, snapshot and separate bounds requests consumed most
      // of this test's budget on a slow CI renderer and could straddle a redraw.
      const point = await page.evaluate(
        ({ scene, control }) =>
          new Promise<{ x: number; y: number }>((resolve) => {
            function locate() {
              const diagnostics = (
                window as Window & {
                  __UNICORN_VALLEY_DIAGNOSTICS__?: { snapshot(): BrowserDiagnosticSnapshot };
                }
              ).__UNICORN_VALLEY_DIAGNOSTICS__;
              const info = diagnostics?.snapshot();
              const target = info?.scenes
                .find((candidate) => candidate.key === scene)
                ?.objects.find(
                  (object) => object.name === control && object.visible && object.interactive,
                );
              const canvas = document.querySelector<HTMLCanvasElement>('#game-container canvas');
              const bounds = canvas?.getBoundingClientRect();
              if (
                !info?.activeScenes.includes(scene) ||
                !target ||
                !bounds?.width ||
                !bounds.height ||
                info.width <= 0 ||
                info.height <= 0
              ) {
                requestAnimationFrame(locate);
                return;
              }
              resolve({
                x: bounds.x + (target.x / info.width) * bounds.width,
                y: bounds.y + (target.y / info.height) * bounds.height,
              });
            }
            locate();
          }),
        { scene: room, control: name },
      );
      await page.mouse.click(point.x, point.y);
    };
    const read = async (name: string) =>
      (await getDiagnosticSnapshot(page)).scenes
        .find((s) => s.key === room)
        ?.objects.find((o) => o.name === name && o.visible)?.text;
    await press('coral-prev');
    await expect.poll(() => read('coral-selection')).toBe('The midnight beach festival');
    await press('coral-play');
    await expect.poll(() => read('coral-targets')).toBe('0/8');
    await press('coral-hint');
    await expect
      .poll(() => read('coral-hint-text'))
      .toMatch(/(top|middle|bottom) (left|centre|right)$/);
    expect(await read('coral-targets')).toBe('0/8');
    await press('wp14-beachcombing-spot:1');
    await expect.poll(() => read('coral-targets')).toBe('1/8');
    await press('coral-book');
    await press('coral-next');
    await press('coral-prev');
    await press('coral-play');
    await expect.poll(() => read('coral-targets')).toBe('1/8');
    const companion = page.locator('[data-mobile-modal-companion="coral-beachcombing"]');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(companion).toBeVisible();
    await expect(companion.getByRole('heading')).toContainText('1/8');
    await companion.getByRole('button', { name: 'Hint', exact: true }).tap();
    await expect(companion).toContainText('Look for this detail');
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(companion).toHaveCount(0);
    await expect.poll(() => read('coral-targets')).toBe('1/8');
    await page.keyboard.press('Escape');
    await waitForScene(page, 'JustGamesScene');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  });
});
