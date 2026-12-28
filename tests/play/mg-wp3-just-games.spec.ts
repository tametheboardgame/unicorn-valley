import { expect, type Page, test } from '@playwright/test';
import { SUNRISE_SPRINT_UNLOCKED_FLAG } from '../../src/content/r3Quests';
import {
  GRAND_FINAL_EXPRESS_TICKET_ITEM_ID,
  GRAND_FINAL_INVITED_FLAG,
} from '../../src/content/r65RaceExpansion';
import { createDefaultSave } from '../../src/game/save/createDefaultSave';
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
  });

  test('opens from the title and exposes every catalogue-visible game without creating a save', async ({
    page,
  }) => {
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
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

    const next = snapshot.scenes
      .find(({ key }) => key === 'JustGamesScene')
      ?.objects.find(({ name }) => name === 'just-games-catalogue-next');
    if (!next) throw new Error('Missing catalogue pagination');
    for (const card of cards) {
      expect(card.y + card.displayHeight / 2).toBeLessThan(next.y - next.displayHeight / 2);
    }

    const storedSave = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY);
    expect(storedSave).toBeNull();
  });

  test('click locks the selected game while hover remains preview-only', async ({ page }) => {
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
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

  test('Racing hides locked Cups and all races in a fresh browser', async ({ page }) => {
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');
    const snapshot = await getDiagnosticSnapshot(page);
    const objects = snapshot.scenes.find(({ key }) => key === 'JustGamesScene')?.objects ?? [];
    expect(objects.find(({ name }) => name === 'just-games-selected-title')?.text).toBe('Racing');
    expect(objects.some(({ name }) => name.startsWith('just-games-cup:'))).toBe(false);
    expect(objects.some(({ name }) => name.startsWith('just-games-variant:'))).toBe(false);
    expect(objects.some(({ name }) => name === 'just-games-play')).toBe(false);
    expect(objects.some(({ text }) => text?.includes('Grand Final'))).toBe(false);
    await page.keyboard.press('Enter');
    expect((await getDiagnosticSnapshot(page)).activeScenes).toContain('JustGamesScene');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  });

  test('shows only real unlocked Cups, and not the merely invited Grand Final', async ({
    page,
  }) => {
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
    const save = createDefaultSave();
    save.world.flags[SUNRISE_SPRINT_UNLOCKED_FLAG] = true;
    save.world.flags[GRAND_FINAL_INVITED_FLAG] = true;
    save.inventory.itemQuantities[GRAND_FINAL_EXPRESS_TICKET_ITEM_ID] = 1;
    await page.evaluate(({ key, save }) => localStorage.setItem(key, JSON.stringify(save)), {
      key: SAVE_KEY,
      save,
    });
    const before = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');
    const groups = async () =>
      (await getDiagnosticSnapshot(page)).scenes
        .find(({ key }) => key === 'JustGamesScene')
        ?.objects.filter(({ name }) => name.startsWith('just-games-cup:'))
        .map(({ name }) => name);
    expect(await groups()).toEqual(['just-games-cup:meadow']);
    await clickNamedObject(page, 'JustGamesScene', 'just-games-cup:meadow');
    await waitForNamedObject(
      page,
      'JustGamesScene',
      'just-games-variant:race-course:rainbow-run-sunrise-sprint',
    );
    await clickNamedObject(page, 'JustGamesScene', 'just-games-cups-back');
    expect(await groups()).toEqual(['just-games-cup:meadow']);
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBe(before);
    await page.keyboard.press('Escape');
    await waitForScene(page, 'TitleScene');
    await page.evaluate((key) => {
      const raw = localStorage.getItem(key);
      if (!raw) throw new Error('Missing disposable Adventure');
      const next = JSON.parse(raw);
      next.world.flags['flag:valley-grand-final-completed'] = true;
      next.activities.racesById['race-course:valley-grand-final'] = {
        bestTimeMs: 123456,
        ribbonIds: [],
      };
      next.activities.miniGameRecords['record:grand-final-finishes'] = 1;
      next.activities.miniGameRecords['record:grand-final-best-place'] = 4;
      localStorage.setItem(key, JSON.stringify(next));
    }, SAVE_KEY);
    const finished = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForNamedObject(page, 'JustGamesScene', 'just-games-cup:grand-final');
    expect(await groups()).toEqual(['just-games-cup:meadow', 'just-games-cup:grand-final']);
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBe(finished);
  });

  test('explicit preview exposes the four Cup groups and non-overlapping race modes', async ({
    page,
  }) => {
    await openDiagnostics(page, '/?diagnostics=1&allRaces=1');
    await waitForScene(page, 'TitleScene');
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForScene(page, 'JustGamesScene');
    const snapshot = await getDiagnosticSnapshot(page);
    const groups =
      snapshot.scenes
        .find(({ key }) => key === 'JustGamesScene')
        ?.objects.filter(({ name }) => name.startsWith('just-games-cup:')) ?? [];
    expect(groups.map(({ name }) => name)).toEqual([
      'just-games-cup:meadow',
      'just-games-cup:crystal',
      'just-games-cup:woods',
      'just-games-cup:beach',
      'just-games-cup:grand-final',
    ]);
    expect(new Set(groups.map(({ x, y }) => `${x}:${y}`)).size).toBe(5);
    for (const group of groups) {
      await clickNamedObject(page, 'JustGamesScene', group.name);
      const detail =
        (await getDiagnosticSnapshot(page)).scenes.find(({ key }) => key === 'JustGamesScene')
          ?.objects ?? [];
      const variants = detail.filter(({ name }) => name.startsWith('just-games-variant:'));
      expect(variants).toHaveLength(
        group.name.endsWith('grand-final') ? 1 : group.name.endsWith('meadow') ? 3 : 4,
      );
      const play = detail.find(({ name }) => name === 'just-games-play');
      if (!play) throw new Error('Missing Play button');
      for (const variant of variants) {
        expect(variant.y + variant.displayHeight / 2).toBeLessThan(play.y - play.displayHeight / 2);
        for (const other of variants.filter(({ name }) => name !== variant.name)) {
          const separated =
            Math.abs(variant.x - other.x) >= (variant.displayWidth + other.displayWidth) / 2 ||
            Math.abs(variant.y - other.y) >= (variant.displayHeight + other.displayHeight) / 2;
          expect(separated).toBe(true);
        }
      }
      await clickNamedObject(page, 'JustGamesScene', 'just-games-cups-back');
      await waitForNamedObject(page, 'JustGamesScene', group.name);
    }
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  });

  test('explicit preview launches the Grand Final without an Adventure save and returns to Just Games', async ({
    page,
  }) => {
    await openDiagnostics(page, '/?diagnostics=1&allRaces=1');
    await waitForScene(page, 'TitleScene');
    await clickNamedObject(page, 'TitleScene', 'title-menu-just-games');
    await waitForNamedObject(page, 'JustGamesScene', 'just-games-cup:grand-final');
    await clickNamedObject(page, 'JustGamesScene', 'just-games-cup:grand-final');
    await waitForNamedObject(
      page,
      'JustGamesScene',
      'just-games-variant:race-course:valley-grand-final',
    );
    await clickNamedObject(page, 'JustGamesScene', 'just-games-play');
    await waitForNamedObject(page, 'GrandFinalRaceScene', 'grand-final-discipline');
    await page.keyboard.press('Escape');
    await clickNamedObject(page, 'GrandFinalRaceScene', 'grand-final-leave');
    await waitForScene(page, 'JustGamesScene');
    expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBeNull();
  });

  test('Escape from Just Games returns to the title', async ({ page }) => {
    await openDiagnostics(page);
    await waitForScene(page, 'TitleScene');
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
    await openDiagnostics(page, '/?diagnostics=1&allRaces=1');
    await waitForScene(page, 'TitleScene');
    await page.locator('[data-title-action="title-menu-just-games"]').tap();
    const menu = page.getByRole('region', { name: 'Just Games' });
    const race = menu.getByRole('button', { name: 'Racing' });
    await expect(menu.getByRole('button', { name: 'Coral Beachcombing' })).toBeVisible();
    await race.tap();
    await expect(menu.getByRole('heading', { name: 'Racing' })).toBeVisible();
    const woods = menu.getByRole('button', { name: 'Whispering Woods Cup' });
    await woods.tap();
    await expect(menu.getByRole('heading', { name: 'Whispering Woods Cup' })).toBeVisible();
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
    await menu.getByRole('button', { name: '← Cups' }).tap();
    await expect(woods).toBeFocused();
    await menu.getByRole('button', { name: 'Crystal Cup' }).tap();
    const trail = menu.getByRole('button', { name: 'Crystal Lantern Trail' });
    await trail.tap();
    await expect(trail).toHaveAttribute('aria-pressed', 'true');
    const play = menu.getByRole('button', { name: 'Play', exact: true });
    await expect(play).toBeInViewport();
    expect((await play.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
    await trail.focus();
    await page.keyboard.press('Escape');
    await expect(menu.getByRole('button', { name: 'Crystal Cup' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(race).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu.getByRole('heading', { name: 'Racing' })).toBeVisible();
    await menu.getByRole('button', { name: '← Games' }).tap();
    await expect(race).toBeVisible();
    await expect(race).toBeFocused();
    await page.setViewportSize({ width: 640, height: 320 });
    const last = menu.getByRole('button', { name: 'Moonbeam Mini Golf' });
    await last.scrollIntoViewIfNeeded();
    const hit = await last.evaluate((button) => {
      const rect = button.getBoundingClientRect();
      return button.contains(
        document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2),
      );
    });
    expect(hit).toBe(true);
    await last.tap();
    await expect(menu.getByRole('heading', { name: 'Moonbeam Mini Golf' })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Play', exact: true })).toBeInViewport();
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
