import { walkThroughDoor } from '../support/walkThroughDoor';
import { expect, test, type Page } from '@playwright/test';
import { setArcadeSpritePosition, waitForNamedObject } from '../support/browserDiagnostics';
import { tapWorldPoint } from '../support/starlightWorld';

interface DiagnosticObject {
  name: string;
  x: number;
  y: number;
  bodyY: number | null;
  bodyWidth: number | null;
  bodyHeight: number | null;
  visible: boolean;
  flipX: boolean;
  displayWidth: number;
  depth: number;
  textureKey: string | null;
}
interface DiagnosticScene {
  key: string;
  camera: {
    scrollX: number;
    scrollY: number;
  };
  objects: DiagnosticObject[];
}
interface Snapshot {
  width: number;
  height: number;
  activeScenes: string[];
  scenes: DiagnosticScene[];
}
interface Diagnostics {
  snapshot(): Snapshot;
  startScene(key: string, data?: object): void;
  setArcadeSpritePosition(key: string, objectName: string, x: number, y: number): void;
}

async function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(() => {
    const diagnostics = (window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics })
      .__UNICORN_VALLEY_DIAGNOSTICS__;
    if (!diagnostics) {
      throw new Error('Diagnostics unavailable');
    }
    return diagnostics.snapshot();
  });
}

async function startInterior(page: Page, interiorId: string): Promise<void> {
  await page.waitForFunction(() =>
    Boolean(
      (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
      ).__UNICORN_VALLEY_DIAGNOSTICS__
        ?.snapshot()
        .activeScenes.includes('TitleScene'),
    ),
  );
  await page.evaluate((id) => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.startScene('VillageInteriorScene', { interiorId: id });
  }, interiorId);
  await expect
    .poll(async () => (await snapshot(page)).activeScenes)
    .toEqual(['VillageInteriorScene']);
}

test('H3.11.1 makes VillageInteriorScene a walkable semantic interior with physical collision', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await startInterior(page, 'bakery');

  const interior = (await snapshot(page)).scenes.find(({ key }) => key === 'VillageInteriorScene');
  if (!interior) {
    throw new Error('Missing VillageInteriorScene');
  }

  const player = interior.objects.find(({ name }) => name === 'world-player-unicorn');
  const shell = interior.objects.find(({ name }) => name === 'village-interior:bakery:room-shell');
  const counter = interior.objects.find(({ name }) => name === 'village-interior:bakery:counter');
  const counterCollider = interior.objects.find(
    ({ name }) => name === 'village-interior-collider:bakery:counter',
  );
  const cinnamon = interior.objects.find(
    ({ name }) => name === 'village-interior-resident:resident:cinnamon',
  );
  const shellMapButton = interior.objects.find(
    ({ name }) => name === 'exploration-shell-map-button',
  );
  const shellLocation = interior.objects.find(({ name }) => name === 'exploration-location-title');

  expect(player).toMatchObject({ x: 750, y: 870, visible: true });
  expect(player?.textureKey?.startsWith('player-unicorn-village-interior:bakery')).toBe(true);
  expect(shell?.visible).toBe(true);
  expect(counter?.visible).toBe(true);
  expect(counterCollider).toMatchObject({ bodyWidth: 390, bodyHeight: 86 });
  expect(cinnamon?.visible).toBe(true);
  expect(interior.objects.some(({ name }) => name === 'village-interior:bakery:exit-gap')).toBe(
    true,
  );
  expect(shellMapButton?.visible).toBe(true);
  expect(shellLocation?.visible).toBe(true);
  expect(
    interior.objects.some(({ name }) => name === 'village-interior:bakery:patisserie-case'),
  ).toBe(true);
  expect(
    interior.objects.some(({ name }) => name === 'village-interior:bakery:magic-cake-dome'),
  ).toBe(true);
  expect(
    interior.objects.some(({ name }) => name === 'village-interior:bakery:bread-counter'),
  ).toBe(true);
  expect(
    interior.objects.some(({ name }) => name === 'village-interior:bakery:doughnut-display'),
  ).toBe(true);
  expect(
    interior.objects.some(({ name }) => name === 'village-interior:bakery:cupcake-display'),
  ).toBe(true);
  expect(
    interior.objects.some(({ name }) => name === 'village-interior:bakery:cupcake-plaque'),
  ).toBe(true);
  expect(
    interior.objects.some(({ name }) => name === 'village-interior:bakery:doughnut-plaque'),
  ).toBe(true);
  expect(
    interior.objects.filter(({ name }) => name === 'village-interior:bakery:cafe-stool').length,
  ).toBe(2);

  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(180);
  await page.keyboard.up('ArrowLeft');
  await expect
    .poll(async () => {
      const current = (await snapshot(page)).scenes.find(
        ({ key }) => key === 'VillageInteriorScene',
      );
      return current?.objects.find(({ name }) => name === 'world-player-unicorn')?.x ?? 750;
    })
    .toBeLessThan(740);

  await page.evaluate(() => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
      'VillageInteriorScene',
      'world-player-unicorn',
      410,
      565,
    );
  });
  await expect
    .poll(async () => {
      const current = (await snapshot(page)).scenes.find(
        ({ key }) => key === 'VillageInteriorScene',
      );
      return current?.objects.some(
        ({ name }) =>
          name === 'interaction-direct-zone:interaction:village-interior:bakery:counter',
      );
    })
    .toBe(true);

  await page.evaluate(() => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
      'VillageInteriorScene',
      'world-player-unicorn',
      750,
      900,
    );
  });
  await walkThroughDoor(page, 'ArrowDown', 'SunbeamVillageScene');
  await expect
    .poll(async () => (await snapshot(page)).activeScenes)
    .toEqual(['SunbeamVillageScene']);
});

test('H3.11.4 gives Story House a dedicated storykeeper and physical reading room', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?diagnostics=1');
  await startInterior(page, 'library');

  const interior = (await snapshot(page)).scenes.find(({ key }) => key === 'VillageInteriorScene');
  if (!interior) {
    throw new Error('Missing VillageInteriorScene');
  }
  const names = new Set(interior.objects.map(({ name }) => name));
  const storyDeskCollider = interior.objects.find(
    ({ name }) => name === 'village-interior-collider:library:counter',
  );

  expect(names.has('village-interior-resident:resident:quill')).toBe(true);
  expect(
    interior.objects.find(({ name }) => name === 'village-interior-resident:resident:quill'),
  ).toMatchObject({ x: 700, y: 745 });
  expect(storyDeskCollider).toMatchObject({ bodyWidth: 300, bodyHeight: 112 });
  expect(
    interior.objects.some(
      ({ name }) => name === 'village-interior-collider:library:counter-front-clearance',
    ),
  ).toBe(false);
  expect(names.has('village-interior-resident:resident:tansy')).toBe(false);
  expect(names.has('village-interior-resident:resident:maple')).toBe(false);
  expect(names.has('village-interior:library:story-rug')).toBe(true);
  expect(names.has('village-interior:library:story-table')).toBe(true);
  expect(names.has('village-interior:library:storykeeper-desk')).toBe(true);
  expect(names.has('village-interior:library:clue-cabinet')).toBe(true);
  expect(names.has('village-interior:library:reading-chair')).toBe(true);
  expect(names.has('village-interior:library:reading-lamp')).toBe(false);
  expect(
    interior.objects.filter(({ name }) => name === 'village-interior:library:bookcase').length,
  ).toBe(3);
  expect(names.has('village-interior:library:secret-passage-bookcase')).toBe(true);
  expect(
    interior.objects.filter(({ name }) => name === 'village-interior:library:reading-cushion')
      .length,
  ).toBe(4);

  // Regression for H3.11.10: the player must approach the desk, but its
  // actual physics body must remain outside the counter's collision rectangle.
  // A hard-coded sprite-centre Y assumes a fixed texture/body scale; rendered
  // unicorn poses can change the body dimensions without removing collision.
  await page.evaluate(() => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
      'VillageInteriorScene',
      'world-player-unicorn',
      660,
      735,
    );
  });
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(420);
  await page.keyboard.up('ArrowUp');
  const afterApproach = (await snapshot(page)).scenes.find(
    ({ key }) => key === 'VillageInteriorScene',
  );
  const movedPlayer = afterApproach?.objects.find(({ name }) => name === 'world-player-unicorn');
  const deskBody = afterApproach?.objects.find(
    ({ name }) => name === 'village-interior-collider:library:counter',
  );
  expect(movedPlayer).toBeDefined();
  expect(deskBody).toBeDefined();
  expect(movedPlayer?.y).toBeLessThan(710);
  expect(movedPlayer?.bodyY).not.toBeNull();
  expect(deskBody?.bodyY).not.toBeNull();
  expect(deskBody?.bodyHeight).toBeGreaterThan(0);
  // Phaser Arcade may round collision contact by less than one logical pixel.
  // A collision-less traverse crosses this boundary by many tens of pixels.
  const deskBottom = (deskBody?.bodyY ?? 0) + (deskBody?.bodyHeight ?? 0);
  expect(movedPlayer?.bodyY ?? -Infinity).toBeGreaterThanOrEqual(deskBottom - 1);

  await page.evaluate(() => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
      'VillageInteriorScene',
      'world-player-unicorn',
      960,
      805,
    );
  });
  await page.keyboard.press('Enter');
  await expect(page.locator('.story-reader-overlay')).toBeVisible();

  const lanternCard = page.locator(
    '.story-library-book[data-story-id="the-lantern-at-the-edge-of-the-woods"]',
  );
  const lanternLayout = await lanternCard.evaluate((card) => {
    const meta = card.querySelector<HTMLElement>('.story-library-meta');
    if (!meta) {
      throw new Error('Missing Lantern progress footer');
    }
    const cardRect = card.getBoundingClientRect();
    const metaRect = meta.getBoundingClientRect();
    return {
      cardBottom: cardRect.bottom,
      cardHeight: cardRect.height,
      metaBottom: metaRect.bottom,
    };
  });
  expect(lanternLayout.cardHeight).toBeGreaterThanOrEqual(218);
  expect(lanternLayout.metaBottom).toBeLessThanOrEqual(lanternLayout.cardBottom - 14);

  // Book cards include their cover alt text and summaries in their accessible names.
  // Scope these role locators to the library toolbar, not the growing catalogue.
  const controlToggles = page.locator('.story-library-control-toggles');
  const searchToggle = controlToggles.getByRole('button', { name: 'Search' });
  const filterToggle = controlToggles.getByRole('button', { name: 'Filters' });
  const categoryToggle = controlToggles.getByRole('button', { name: /Categories/ });
  await expect(searchToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(filterToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(categoryToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#story-library-search-panel')).toBeHidden();
  await expect(page.locator('#story-library-filter-panel')).toBeHidden();
  await expect(page.locator('#story-library-category-panel')).toBeHidden();

  await categoryToggle.click();
  await expect(page.locator('#story-library-category-panel')).toBeVisible();
  await categoryToggle.click();
  await expect(page.locator('#story-library-category-panel')).toBeHidden();

  await searchToggle.click();
  await expect(page.locator('#story-library-search-panel')).toBeVisible();
  await filterToggle.click();
  await expect(page.locator('#story-library-filter-panel')).toBeVisible();

  await page.locator('.story-library-book[data-story-id="the-duck-bread-baker"]').click();
  await expect(page.locator('.story-reader-title-wrap span')).toHaveText('Page 1 of 41');

  const scrollerBox = await page.locator('.story-reader-scroller').boundingBox();
  const paperBox = await page.locator('.story-reader-paper').boundingBox();
  if (!scrollerBox || !paperBox) {
    throw new Error('Missing Story House reader geometry');
  }

  await page.mouse.click(
    Math.min(scrollerBox.x + scrollerBox.width - 4, paperBox.x + paperBox.width + 20),
    paperBox.y + 80,
  );
  await expect(page.locator('.story-reader-title-wrap span')).toHaveText('Page 2 of 41');

  const activePaper = page.locator('.story-reader-paper');
  const swipeBox = await activePaper.boundingBox();
  if (!swipeBox) throw new Error('Missing Story House page geometry for swipe');
  const swipeY = swipeBox.y + Math.min(140, swipeBox.height / 2);
  await page.mouse.move(swipeBox.x + swipeBox.width * 0.72, swipeY);
  await page.mouse.down();
  await page.mouse.move(swipeBox.x + swipeBox.width * 0.28, swipeY, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('.story-reader-title-wrap span')).toHaveText('Page 3 of 41');

  await page.getByRole('button', { name: 'Library' }).click();
  await expect(page.getByRole('heading', { name: 'Story House Library' })).toBeVisible();
  await page.getByRole('button', { name: 'Close Story House Library' }).click();
  await expect(page.locator('.story-reader-overlay')).toHaveCount(0);
  await expect
    .poll(async () => (await snapshot(page)).activeScenes)
    .toEqual(['VillageInteriorScene']);

  await expect
    .poll(async () => {
      const current = (await snapshot(page)).scenes.find(
        ({ key }) => key === 'VillageInteriorScene',
      );
      return current?.objects.some(({ name }) => name === 'world-player-unicorn') ?? false;
    })
    .toBe(true);

  const beforeMove = (await snapshot(page)).scenes
    .find(({ key }) => key === 'VillageInteriorScene')
    ?.objects.find(({ name }) => name === 'world-player-unicorn')?.x;
  if (typeof beforeMove !== 'number') {
    throw new Error('Story House close did not restore the player entity');
  }

  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(180);
  await page.keyboard.up('ArrowLeft');
  await expect
    .poll(async () => {
      const current = (await snapshot(page)).scenes.find(
        ({ key }) => key === 'VillageInteriorScene',
      );
      return current?.objects.find(({ name }) => name === 'world-player-unicorn')?.x ?? beforeMove;
    })
    .toBeLessThan(beforeMove);
});

test('H3.11.2 Cinnamon uses the production dialogue menu to open the Bakery shop', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await startInterior(page, 'bakery');

  await page.evaluate(() => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
      'VillageInteriorScene',
      'world-player-unicorn',
      750,
      545,
    );
  });
  await page.keyboard.press('Enter');

  await expect
    .poll(async () => {
      const interior = (await snapshot(page)).scenes.find(
        ({ key }) => key === 'VillageInteriorScene',
      );
      return interior?.objects.filter(({ name }) => name.startsWith('dialogue-production-choice-'))
        .length;
    })
    .toBe(2);

  await page.keyboard.press('Enter');

  await expect
    .poll(async () => {
      const interior = (await snapshot(page)).scenes.find(
        ({ key }) => key === 'VillageInteriorScene',
      );
      return interior?.objects.some(({ name }) => name === 'bakery-shop-title') ?? false;
    })
    .toBe(true);
});

test('H3.11.3 gives Twinkle & Thread a dedicated walkable boutique and shopkeeper', async ({
  page,
}) => {
  await page.goto('/?diagnostics=1');
  await startInterior(page, 'accessory-shop');

  const interior = (await snapshot(page)).scenes.find(({ key }) => key === 'VillageInteriorScene');
  if (!interior) throw new Error('Missing VillageInteriorScene');

  const names = new Set(interior.objects.map(({ name }) => name));
  expect(names.has('village-interior-resident:resident:velvet')).toBe(true);
  expect(names.has('village-interior:accessory-shop:counter')).toBe(true);
  expect(names.has('village-interior:accessory-shop:wall-rack')).toBe(true);
  expect(names.has('village-interior:accessory-shop:display-ribbons')).toBe(true);
  expect(names.has('village-interior:accessory-shop:display-home')).toBe(true);
  expect(names.has('village-interior:accessory-shop:mirror')).toBe(true);
  await page.evaluate(() => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
      'VillageInteriorScene',
      'world-player-unicorn',
      760,
      650,
    );
  });
  await expect
    .poll(async () => {
      const current = (await snapshot(page)).scenes.find(
        ({ key }) => key === 'VillageInteriorScene',
      );
      return (
        current?.objects.some(
          ({ name }) =>
            name ===
            'interaction-direct-zone:interaction:village-interior:accessory-shop:shopkeeper',
        ) ?? false
      );
    })
    .toBe(true);

  await page.keyboard.press('Enter');

  await expect
    .poll(async () => {
      const current = (await snapshot(page)).scenes.find(
        ({ key }) => key === 'VillageInteriorScene',
      );
      return current?.objects.filter(({ name }) => name.startsWith('dialogue-production-choice-'))
        .length;
    })
    .toBe(2);

  await page.keyboard.press('Enter');

  await expect
    .poll(async () => {
      const snapshotState = await snapshot(page);
      const current = snapshotState.scenes.find(({ key }) => key === 'VillageInteriorScene');
      return {
        activeScenes: snapshotState.activeScenes,
        hasShop: current?.objects.some(({ name }) => name === 'twinkle-shop-title') ?? false,
      };
    })
    .toEqual({
      activeScenes: ['VillageInteriorScene'],
      hasShop: true,
    });

  // Close the shop overlay, then tap Velvet herself. The direct hit area must be over the
  // visible shopkeeper, not down at the customer's standing point.
  await page.keyboard.press('Escape');
  await expect
    .poll(async () => {
      const current = (await snapshot(page)).scenes.find(
        ({ key }) => key === 'VillageInteriorScene',
      );
      return current?.objects.some(({ name }) => name === 'twinkle-shop-title') ?? false;
    })
    .toBe(false);

  const velvetZone = (await snapshot(page)).scenes
    .find(({ key }) => key === 'VillageInteriorScene')
    ?.objects.find(
      ({ name }) =>
        name === 'interaction-direct-zone:interaction:village-interior:accessory-shop:shopkeeper',
    );
  expect(velvetZone).toBeDefined();
  expect(velvetZone).toMatchObject({ x: 760, y: 540 });

  // Closing a modal deliberately suppresses world activation briefly so the close
  // click/key cannot fall through into the scene behind it. This is a new intentional
  // interaction, so wait past that guard before tapping Velvet again.
  await page.waitForTimeout(200);
  const current = await snapshot(page);
  const currentInterior = current.scenes.find(({ key }) => key === 'VillageInteriorScene');
  const currentVelvetZone = currentInterior?.objects.find(
    ({ name }) =>
      name === 'interaction-direct-zone:interaction:village-interior:accessory-shop:shopkeeper',
  );
  if (!currentInterior || !currentVelvetZone) {
    throw new Error('Velvet interaction zone disappeared before the direct tap.');
  }

  const canvasBounds = await page.locator('canvas').boundingBox();
  if (!canvasBounds) {
    throw new Error('Game canvas has no browser bounds.');
  }
  const screenX = currentVelvetZone.x - currentInterior.camera.scrollX;
  const screenY = currentVelvetZone.y - currentInterior.camera.scrollY;
  await page.mouse.click(
    canvasBounds.x + (screenX / current.width) * canvasBounds.width,
    canvasBounds.y + (screenY / current.height) * canvasBounds.height,
  );

  await expect
    .poll(async () => {
      const current = (await snapshot(page)).scenes.find(
        ({ key }) => key === 'VillageInteriorScene',
      );
      return current?.objects.filter(({ name }) => name.startsWith('dialogue-production-choice-'))
        .length;
    })
    .toBe(2);
});

test('SH1.2A switches independent illustration sets and remembers the choice', async ({ page }) => {
  await page.goto('/?diagnostics=1');
  await startInterior(page, 'library');
  await page.evaluate(() => {
    (
      window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
    ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
      'VillageInteriorScene',
      'world-player-unicorn',
      960,
      805,
    );
  });
  await page.keyboard.press('Enter');
  await expect(page.locator('.story-reader-overlay')).toBeVisible();

  await page.locator('.story-library-book[data-story-id="the-hare-and-the-tortoise"]').click();

  // SH1.6 replaced the old nav-labelled switch and long button labels with a
  // compact Modern / Classic control group. Check the actual image-set contract.
  const illustrationSwitch = page.locator('.story-reader-illustration-switch');
  const modern = illustrationSwitch.getByRole('button', { name: 'Modern', exact: true });
  const classic = illustrationSwitch.getByRole('button', { name: 'Classic', exact: true });
  await expect(illustrationSwitch).toBeVisible();
  await expect(modern).toHaveAttribute('aria-pressed', 'true');

  const modernImage = page.locator('.story-reader-illustration img').first();
  await expect(modernImage).toHaveAttribute('src', /\S+/);
  const modernSrc = await modernImage.getAttribute('src');

  await classic.click();
  await expect(page.locator('.story-reader-paper')).toHaveAttribute(
    'data-story-illustration-set-id',
    'classic',
  );
  await expect(classic).toHaveAttribute('aria-pressed', 'true');
  const classicImage = page.locator('.story-reader-illustration img').first();
  await expect(classicImage).toHaveAttribute('src', /\S+/);
  expect(await classicImage.getAttribute('src')).not.toBe(modernSrc);

  await page.getByRole('button', { name: 'Library' }).click();
  await page.locator('.story-library-book[data-story-id="the-hare-and-the-tortoise"]').click();
  await expect(
    page
      .locator('.story-reader-illustration-switch')
      .getByRole('button', { name: 'Classic', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Library' }).click();
  await page.locator('.story-library-book[data-story-id="the-duck-bread-baker"]').click();
  await expect(page.locator('.story-reader-illustration-switch')).toHaveCount(0);
});

test('bedtime appearance works in the physical Story House without changing Adventure state', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?diagnostics=1');
  await startInterior(page, 'library');
  const openAtShelf = async () => {
    await page.evaluate(() => {
      (
        window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
      ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
        'VillageInteriorScene',
        'world-player-unicorn',
        960,
        805,
      );
    });
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Story House Library' })).toBeVisible();
  };
  const save = () => page.evaluate(() => localStorage.getItem('unicorn-valley.save'));
  await openAtShelf();
  const before = await save();
  const root = page.locator('.story-reader-overlay');
  const theme = page.getByRole('button', { name: 'Dark mode', exact: true });
  await expect(root).toHaveAttribute('data-reader-theme', 'light');
  await theme.click();
  await expect(root).toHaveAttribute('data-reader-theme', 'dark');
  expect(await save()).toBe(before);
  await page.locator('.story-library-book[data-story-id="rapunzel"]').click();
  const settings = page.getByRole('button', { name: 'Reading settings', exact: true });
  const paper = page.locator('.story-reader-paper');
  await expect(paper).toHaveAttribute('data-chapter-id', 'garden-bargain');
  await expect(settings).toHaveAttribute('aria-expanded', 'false');
  await settings.click();
  await expect(settings).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('button', { name: 'Make text larger' })).toBeVisible();
  await settings.click();
  await expect(settings).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('button', { name: 'Make text larger' })).toBeHidden();
  await expect(paper).toHaveAttribute('data-chapter-id', 'garden-bargain');
  await page.getByRole('button', { name: 'Library' }).click();
  await page.getByRole('button', { name: 'Close Story House Library' }).click();
  await expect(root).toHaveCount(0);
  await openAtShelf();
  await expect(root).toHaveAttribute('data-reader-theme', 'dark');
  await expect(theme).toHaveAttribute('aria-pressed', 'true');
  const beforeSecondToggle = await save();
  await theme.click();
  await expect(root).toHaveAttribute('data-reader-theme', 'light');
  expect(await save()).toBe(beforeSecondToggle);
  await page.getByRole('button', { name: 'Close Story House Library' }).click();
  await expect(root).toHaveCount(0);
  expect((await snapshot(page)).activeScenes).toContain('VillageInteriorScene');
});

test.describe('Sunbeam shop artwork', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  const key = 'VillageInteriorScene';

  test('tapping the cupcake stack walks to its own illustrated tray', async ({ page }) => {
    await page.goto('/?diagnostics=1');
    await startInterior(page, 'bakery');
    await waitForNamedObject(page, key, 'village-interior:bakery:oven-fire');
    await waitForNamedObject(page, key, 'village-interior:bakery:cupcake-display');
    await tapWorldPoint(page, key, { x: 420, y: 622 }, true);
    await waitForNamedObject(page, key, 'bakery-shop-title');
    await waitForNamedObject(page, key, 'shop-picture:item:lemon-sparkle-cupcake');
    await waitForNamedObject(page, key, 'shop-info:item:berry-cloud-cupcake');
  });

  for (const [room, item, fromX, fromY, x, y] of [
    ['bakery', 'berry-bun', 1030, 786, 410, 435],
    ['bakery', 'honey-oat-loaf', 430, 780, 1090, 448],
    ['accessory-shop', 'starlight-shell-ribbon', 464, 534, 1080, 423],
  ] as const) {
    test(`tapping across ${room} reaches the ${item} counter in one walk`, async ({ page }) => {
      await page.goto('/?diagnostics=1');
      await startInterior(page, room);
      await waitForNamedObject(page, key, `village-interior:${room}:counter`);
      await page.evaluate(
        ({ key, fromX, fromY }) => {
          (
            window as typeof window & { __UNICORN_VALLEY_DIAGNOSTICS__?: Diagnostics }
          ).__UNICORN_VALLEY_DIAGNOSTICS__?.setArcadeSpritePosition(
            key,
            'world-player-unicorn',
            fromX,
            fromY,
          );
        },
        { key, fromX, fromY },
      );
      await tapWorldPoint(page, key, { x, y }, true);
      await waitForNamedObject(page, key, `shop-info:item:${item}`);
      const player = (await snapshot(page)).scenes
        .find((s) => s.key === key)
        ?.objects.find((o) => o.name === 'world-player-unicorn');
      expect(Math.abs((player?.x ?? 0) - x)).toBeLessThan(155);
    });
  }

  test('the Try on button leaves the player visible in front of the mirror', async ({ page }) => {
    await page.goto('/?diagnostics=1');
    await startInterior(page, 'accessory-shop');
    await waitForNamedObject(page, key, 'village-interior:accessory-shop:mirror');
    await setArcadeSpritePosition(page, key, 'world-player-unicorn', 1190, 815);
    await waitForNamedObject(page, key, 'village-interior:accessory-shop:reflection');
    // The fixed touch action starts at y=490 on the 720px game canvas.
    await expect
      .poll(async () => {
        const scene = (await snapshot(page)).scenes.find((s) => s.key === key);
        const player = scene?.objects.find((o) => o.name === 'world-player-unicorn');
        return scene && player ? player.y - scene.camera.scrollY : Infinity;
      })
      .toBeLessThan(480);
  });

  test('the glass shows partial reflections at both edges and perspective down the aisle', async ({
    page,
  }) => {
    await page.goto('/?diagnostics=1');
    await startInterior(page, 'accessory-shop');
    const prefix = 'village-interior:accessory-shop:';
    await waitForNamedObject(page, key, `${prefix}mirror`);
    const stand = async (x: number, y: number) => {
      await setArcadeSpritePosition(page, key, 'world-player-unicorn', x, y);
      // Let the world finish its post-update before sampling the new pose.
      await page.evaluate(
        () =>
          new Promise<void>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      );
      const objects = (await snapshot(page)).scenes.find((s) => s.key === key)?.objects ?? [];
      const find = (name: string) => {
        const object = objects.find((o) => o.name === prefix + name);
        if (!object) throw new Error(`Missing mirror layer ${name}`);
        return object;
      };
      const image = find('reflection');
      expect(image.depth).toBeGreaterThan(find('silvering').depth);
      expect(image.depth).toBeLessThan(find('mirror').depth);
      return image;
    };

    const close = await stand(1190, 790);
    const middle = await stand(1190, 868);
    const far = await stand(1190, 945);
    for (const image of [close, middle, far]) {
      expect(image.visible).toBe(true);
      expect(image.x).toBeCloseTo(1190);
    }
    expect(close.displayWidth).toBeGreaterThan(middle.displayWidth);
    expect(middle.displayWidth).toBeGreaterThan(far.displayWidth);
    expect(far.displayWidth).toBeLessThan(close.displayWidth * 0.7);
    for (const direction of [-1, 1]) {
      const edge = await stand(1190 + direction * 90, 814);
      expect(edge.visible).toBe(true);
      const offset = direction * (edge.x - 1190);
      // The centre is outside the glass but part of the pony is still inside.
      expect(offset).toBeGreaterThan(70);
      expect(offset - edge.displayWidth / 2).toBeLessThan(70);
      expect((await stand(1190 + direction * 160, 814)).visible).toBe(false);
    }
    expect((await stand(1360, 690)).visible).toBe(false);
    expect((await stand(1190, 565)).visible).toBe(false);
  });

  test('the boutique mirror reflects the approaching player and opens the fitting view', async ({
    page,
  }) => {
    await page.goto('/?diagnostics=1');
    await startInterior(page, 'accessory-shop');
    const reflection = 'village-interior:accessory-shop:reflection';
    const objects = async () =>
      (await snapshot(page)).scenes.find((s) => s.key === key)?.objects ?? [];
    await waitForNamedObject(page, key, 'village-interior:accessory-shop:mirror');
    expect((await objects()).find((o) => o.name === reflection)?.visible).toBe(false);
    await tapWorldPoint(page, key, { x: 1190, y: 635 }, true);
    await waitForNamedObject(page, key, 'twinkle-wardrobe-title');
    await waitForNamedObject(page, key, 'twinkle-fitting-portrait');
    const view = await objects();
    const player = view.find((o) => o.name === 'world-player-unicorn');
    expect(player?.textureKey).toBeTruthy();
    expect(typeof player?.flipX).toBe('boolean');
    expect(view.find((o) => o.name === reflection)?.x).toBeLessThan(1190);
    for (const name of [reflection, 'twinkle-fitting-portrait']) {
      expect(view.find((o) => o.name === name)).toMatchObject({
        visible: true,
        textureKey: player?.textureKey,
        flipX: player?.flipX,
      });
    }
  });
});
