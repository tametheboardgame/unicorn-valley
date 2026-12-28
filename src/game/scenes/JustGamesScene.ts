import Phaser from 'phaser';
import { WORLD } from '../../content/everhorn';
import { crossingProgress } from '../../content/valleyCritters';
import { GAME_WIDTH } from '../config/gameConstants';
import {
  getJustGamesRaceGroups,
  type JustGamesRaceCup,
  type JustGamesRaceGroup,
  justGamesRacePreviewEnabled,
} from '../minigames/JustGamesRaceAccess';
import {
  getJustGamesDefinitions,
  MINI_GAME_IDS,
  type MiniGameDefinition,
  type MiniGameGroup,
  type MiniGameVariantDefinition,
} from '../minigames/MiniGameCatalogue';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { getBrowserSaveService } from '../save/browserSaveService';
import { CompactGameCatalogue } from '../ui/CompactGameCatalogue';
import { drawEnamel, ENAMEL_INK, ENAMEL_SOFT_INK } from '../ui/UiEnamel';
import { createUiActionHitTarget } from '../ui/UiPrimitives';
import { UI_FONT } from '../ui/uiTheme';

const LIST_X = 330;
const DETAIL_X = 935;
const PANEL_Y = 390;
const PANEL_HEIGHT = 548;
const CARD_WIDTH = 240;
const CARD_HEIGHT = 92;
const CARD_COLUMNS = 2;
const GAME_PAGE_SIZE = 8;
const VARIANT_PAGE_SIZE = 6;
const VARIANT_COLUMNS = 2;
const VARIANT_BUTTON_WIDTH = 207;
const VARIANT_BUTTON_HEIGHT = 58;
const VARIANT_COLUMN_GAP = 14;
const VARIANT_ROW_GAP = 13;
const VARIANT_GRID_Y = 372;

interface CatalogueCard {
  definition: MiniGameDefinition;
  surface: Phaser.GameObjects.Graphics;
  hitTarget: Phaser.GameObjects.Rectangle;
  icon: Phaser.GameObjects.Text;
  title: Phaser.GameObjects.Text;
  group: Phaser.GameObjects.Text;
}

interface VariantButton {
  definition: MiniGameVariantDefinition;
  globalIndex: number;
  x: number;
  y: number;
  width: number;
  surface: Phaser.GameObjects.Graphics;
  hitTarget: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
}

const GROUP_LABELS: Readonly<Record<MiniGameGroup, string>> = {
  race: 'Race',
  sport: 'Sport',
  puzzle: 'Puzzle',
  making: 'Making',
  exploration: 'Explore',
  other: 'Game',
};

const GROUP_ICONS: Readonly<Record<MiniGameGroup, string>> = {
  race: '🏁',
  sport: '🥏',
  puzzle: '♟️',
  making: '🍰',
  exploration: '🔎',
  other: '✨',
};

export class JustGamesScene extends Phaser.Scene {
  private definitions: MiniGameDefinition[] = [];
  private selectedGameIndex = 0;
  private hoveredGameIndex: number | null = null;
  private selectedVariantIndex = 0;
  private raceGroups: JustGamesRaceGroup[] = [];
  private raceGroupId: JustGamesRaceCup | null = null;
  private raceGroupIndex = 0;
  private variantPageIndex = 0;
  private catalogueLayer: Phaser.GameObjects.Container | null = null;
  private cards: CatalogueCard[] = [];
  private variantButtons: VariantButton[] = [];
  private detailLayer: Phaser.GameObjects.Container | null = null;
  private statusText: Phaser.GameObjects.Text | null = null;
  private launching = false;
  private compactCatalogue: CompactGameCatalogue | null = null;
  // Phaser can deliver the same ESC keydown to the catalogue just resumed by
  // the departing mini-game. A resumed menu must only accept a *new* keypress.
  private lastResumedAtMs = -1;

  public constructor() {
    super('JustGamesScene');
  }

  public create(): void {
    const previewGame = this.registry.get('arcadePreview');
    const loaded = getBrowserSaveService().loadWithResult({ repairStorage: false });
    this.raceGroups = getJustGamesRaceGroups(loaded.save, justGamesRacePreviewEnabled());
    this.raceGroupId = null;
    this.raceGroupIndex = 0;
    const unlocked = loaded.status === 'loaded' && crossingProgress(loaded.save).open;
    this.definitions = getJustGamesDefinitions().filter(
      (d) =>
        d.justGames.availability === 'always' ||
        (d.id === 'critter-crossing' && (unlocked || previewGame === d.id)),
    );
    this.selectedGameIndex = 0;
    this.hoveredGameIndex = null;
    this.selectedVariantIndex = 0;
    this.variantPageIndex = 0;
    this.cards = [];
    this.variantButtons = [];
    this.detailLayer = null;
    this.launching = false;
    this.lastResumedAtMs = -1;

    this.cameras.main.setBackgroundColor('#251932');
    this.createBackdrop();
    this.createCatalogue();
    this.compactCatalogue = new CompactGameCatalogue({
      game: (index) => this.selectGame(index),
      variant: (index) => this.selectVariant(index),
      raceGroup: (id) => this.selectRaceGroup(id),
      play: () => void this.playSelectedGame(),
      home: () => this.returnToTitle(),
    });
    this.renderSelection();

    this.input.keyboard?.on('keydown-UP', this.selectPreviousGame, this);
    this.input.keyboard?.on('keydown-DOWN', this.selectNextGame, this);
    this.input.keyboard?.on('keydown-LEFT', this.selectPreviousVariant, this);
    this.input.keyboard?.on('keydown-RIGHT', this.selectNextVariant, this);
    this.input.keyboard?.on('keydown-ENTER', this.playFromKeyboard, this);
    this.input.keyboard?.on('keydown-SPACE', this.playFromKeyboard, this);
    this.input.keyboard?.on('keydown-ESC', this.handleEscape, this);
    this.events.on(Phaser.Scenes.Events.RESUME, this.handleResume, this);
    this.events.on(Phaser.Scenes.Events.PAUSE, this.handlePause, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-UP', this.selectPreviousGame, this);
      this.input.keyboard?.off('keydown-DOWN', this.selectNextGame, this);
      this.input.keyboard?.off('keydown-LEFT', this.selectPreviousVariant, this);
      this.input.keyboard?.off('keydown-RIGHT', this.selectNextVariant, this);
      this.input.keyboard?.off('keydown-ENTER', this.playFromKeyboard, this);
      this.input.keyboard?.off('keydown-SPACE', this.playFromKeyboard, this);
      this.input.keyboard?.off('keydown-ESC', this.handleEscape, this);
      this.events.off(Phaser.Scenes.Events.RESUME, this.handleResume, this);
      this.events.off(Phaser.Scenes.Events.PAUSE, this.handlePause, this);
      this.compactCatalogue?.destroy();
      this.compactCatalogue = null;
      this.detailLayer?.destroy(true);
      this.detailLayer = null;
      this.catalogueLayer = null;
      this.cards = [];
      this.variantButtons = [];
      this.statusText = null;
    });
    const preview = this.registry.get('arcadePreview');
    if (preview) {
      this.registry.remove('arcadePreview');
      const index = this.definitions.findIndex(({ id }) => id === preview);
      if (index >= 0) {
        this.selectGame(index);
        const requested = new URLSearchParams(location.search).get('variant');
        const variant = this.visibleVariants(this.currentDefinition()).findIndex(
          ({ id }) => id === requested,
        );
        if (variant >= 0) this.selectVariant(variant);
        void this.playSelectedGame();
      }
    }
  }

  private createBackdrop(): void {
    drawEnamel(
      this.add.graphics().setName('just-games-frame'),
      LIST_X,
      PANEL_Y,
      548,
      PANEL_HEIGHT,
      'panel',
      30,
    );

    this.add
      .text(GAME_WIDTH / 2, 55, 'Just Games', {
        color: '#fff7d6',
        fontFamily: UI_FONT,
        fontSize: '36px',
        fontStyle: 'bold',
        stroke: '#52366b',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(5);

    const practice = `Practise freely. Your ${WORLD} adventure is safe here.`;
    this.add
      .text(GAME_WIDTH / 2, 96, practice, {
        color: '#f8eefa',
        fontFamily: UI_FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(5);

    this.createButton(112, 54, 170, '← Home', 'just-games-back', () => this.returnToTitle());
  }

  private createCatalogue(): void {
    const heading = this.add
      .text(LIST_X, 153, 'Choose a game', {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '21px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(5);
    heading.setName('just-games-list-heading');

    this.renderCataloguePage();
  }

  private renderCataloguePage(): void {
    this.catalogueLayer?.destroy(true);
    this.catalogueLayer = this.add.container(0, 0).setDepth(3);
    this.cards = [];
    const start = Math.floor(this.selectedGameIndex / GAME_PAGE_SIZE) * GAME_PAGE_SIZE;
    const games = this.definitions.slice(start, start + GAME_PAGE_SIZE);
    games.forEach((definition, slot) => {
      const index = start + slot;
      const x = LIST_X + (slot % CARD_COLUMNS === 0 ? -128 : 128);
      const y = 215 + Math.floor(slot / CARD_COLUMNS) * 104;
      const surface = this.add.graphics();
      const hitTarget = createUiActionHitTarget(
        this,
        x,
        y,
        CARD_WIDTH,
        CARD_HEIGHT,
        `just-games-card:${definition.id}`,
      );
      const icon = this.add
        .text(x - 87, y - 7, GROUP_ICONS[definition.group], {
          fontFamily: UI_FONT,
          fontSize: '26px',
        })
        .setOrigin(0.5);
      const title = this.add
        .text(x - 62, y - 10, definition.title, {
          color: ENAMEL_INK,
          fontFamily: UI_FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          wordWrap: { width: CARD_WIDTH - 70 },
        })
        .setOrigin(0, 0.5);
      const group = this.add
        .text(x - 62, y + 24, GROUP_LABELS[definition.group], {
          color: ENAMEL_SOFT_INK,
          fontFamily: UI_FONT,
          fontSize: '12px',
          fontStyle: 'bold',
        })
        .setOrigin(0, 0.5);
      const card: CatalogueCard = { definition, surface, hitTarget, icon, title, group };
      hitTarget.on('pointerover', () => {
        if (this.launching) return;
        this.hoveredGameIndex = index;
        this.renderCatalogueCards();
      });
      hitTarget.on('pointerout', () => {
        this.hoveredGameIndex = null;
        this.renderCatalogueCards();
      });
      hitTarget.on('pointerdown', () => this.selectGame(index));
      this.catalogueLayer?.add([surface, hitTarget, icon, title, group]);
      this.cards.push(card);
    });

    if (this.definitions.length > GAME_PAGE_SIZE) {
      const page = start / GAME_PAGE_SIZE;
      const pages = Math.ceil(this.definitions.length / GAME_PAGE_SIZE);
      const turn = (direction: number) =>
        this.selectGame(((page + direction + pages) % pages) * GAME_PAGE_SIZE);
      this.createButton(
        LIST_X - 123,
        622,
        112,
        '‹ Previous',
        'just-games-catalogue-prev',
        () => turn(-1),
        this.catalogueLayer,
      );
      this.createButton(
        LIST_X + 123,
        622,
        112,
        'Next ›',
        'just-games-catalogue-next',
        () => turn(1),
        this.catalogueLayer,
      );
      this.catalogueLayer.add(
        this.add
          .text(LIST_X, 622, `${page + 1} / ${pages}`, {
            color: ENAMEL_SOFT_INK,
            fontFamily: UI_FONT,
            fontSize: '16px',
          })
          .setOrigin(0.5),
      );
    }
  }

  private selectGame(index: number): void {
    if (this.launching || index === this.selectedGameIndex) return;
    const changesPage =
      Math.floor(index / GAME_PAGE_SIZE) !== Math.floor(this.selectedGameIndex / GAME_PAGE_SIZE);
    this.selectedGameIndex = index;
    this.raceGroupId = null;
    this.raceGroupIndex = 0;
    if (changesPage) this.renderCataloguePage();
    this.selectedVariantIndex = 0;
    this.variantPageIndex = 0;
    this.renderSelection();
  }

  private renderSelection(): void {
    this.renderCatalogueCards();
    this.renderDetails();
  }

  private renderCatalogueCards(): void {
    const selectedId = this.currentDefinition()?.id;
    const hoveredId =
      this.hoveredGameIndex === null ? undefined : this.definitions[this.hoveredGameIndex]?.id;
    for (const card of this.cards) {
      const selected = card.definition.id === selectedId;
      drawEnamel(
        card.surface.clear(),
        card.hitTarget.x,
        card.hitTarget.y,
        CARD_WIDTH,
        CARD_HEIGHT,
        'plum',
        20,
        selected || card.definition.id === hoveredId,
      );
      card.group.setColor(selected ? '#ffe3a8' : ENAMEL_SOFT_INK);
    }
  }

  private renderDetails(): void {
    this.detailLayer?.destroy(true);
    this.variantButtons = [];
    this.detailLayer = this.add.container(0, 0).setDepth(4);
    this.statusText = null;

    const definition = this.currentDefinition();
    if (!definition) {
      return;
    }

    const panel = this.add.graphics().setName('just-games-detail-surface');
    drawEnamel(panel, DETAIL_X, PANEL_Y, 548, PANEL_HEIGHT, 'panel', 30);
    this.detailLayer.add(panel);

    const icon = this.add
      .text(DETAIL_X, 172, GROUP_ICONS[definition.group], {
        fontFamily: UI_FONT,
        fontSize: '38px',
      })
      .setOrigin(0.5);
    const raceGroup = this.currentRaceGroup();
    const title = this.add
      .text(DETAIL_X, 216, raceGroup?.title ?? definition.title, {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '28px',
        fontStyle: 'bold',
        align: 'center',
      })
      .setName('just-games-selected-title')
      .setOrigin(0.5);
    const description = this.add
      .text(DETAIL_X, 264, raceGroup ? 'Choose a race to practise.' : definition.description, {
        color: ENAMEL_SOFT_INK,
        fontFamily: UI_FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 448 },
      })
      .setOrigin(0.5);
    this.detailLayer.add([icon, title, description]);

    if (this.isRacing() && !raceGroup) {
      this.renderRaceGroups();
      this.refreshCompactCatalogue();
      return;
    }

    if (raceGroup) {
      this.createButton(
        DETAIL_X - 185,
        164,
        140,
        '← Cups',
        'just-games-cups-back',
        () => this.selectRaceGroup(null),
        this.detailLayer,
        !this.launching,
        44,
      );
    }

    const variants = this.visibleVariants(definition);
    const pageCount = Math.max(1, Math.ceil(variants.length / VARIANT_PAGE_SIZE));
    this.variantPageIndex = Phaser.Math.Clamp(this.variantPageIndex, 0, pageCount - 1);
    const pageStart = this.variantPageIndex * VARIANT_PAGE_SIZE;
    const pageVariants = variants.slice(pageStart, pageStart + VARIANT_PAGE_SIZE);

    if (variants.length > 0) {
      const labelText =
        variants.length > 1
          ? `Choose a mode${pageCount > 1 ? ` • ${this.variantPageIndex + 1}/${pageCount}` : ''}`
          : 'Game mode';
      const label = this.add
        .text(DETAIL_X, 310, labelText, {
          color: ENAMEL_INK,
          fontFamily: UI_FONT,
          fontSize: '15px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      this.detailLayer.add(label);

      if (pageCount > 1) {
        this.createVariantPageButton(DETAIL_X - 205, 310, '‹', 'just-games-variants-prev', () =>
          this.changeVariantPage(-1),
        );
        this.createVariantPageButton(DETAIL_X + 205, 310, '›', 'just-games-variants-next', () =>
          this.changeVariantPage(1),
        );
      }

      pageVariants.forEach((variant, pageIndex) => {
        const row = Math.floor(pageIndex / VARIANT_COLUMNS);
        const column = pageIndex % VARIANT_COLUMNS;
        const xOffset = ((VARIANT_BUTTON_WIDTH + VARIANT_COLUMN_GAP) / 2) * (column === 0 ? -1 : 1);
        const y = VARIANT_GRID_Y + row * (VARIANT_BUTTON_HEIGHT + VARIANT_ROW_GAP);
        this.createVariantButton(
          DETAIL_X + xOffset,
          y,
          VARIANT_BUTTON_WIDTH,
          variant,
          pageStart + pageIndex,
        );
      });
    }

    const playY = 602;
    this.createButton(
      DETAIL_X,
      playY,
      300,
      this.launching ? 'Opening…' : '▶ Play',
      'just-games-play',
      () => void this.playSelectedGame(),
      this.detailLayer,
      !this.launching,
    );

    const hint = this.add
      .text(
        DETAIL_X,
        647,
        variants.length > 1
          ? '↑ ↓ choose game   •   ← → choose mode   •   Enter play'
          : '↑ ↓ choose game   •   Enter play',
        {
          color: ENAMEL_SOFT_INK,
          fontFamily: UI_FONT,
          fontSize: '13px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 448 },
        },
      )
      .setOrigin(0.5);
    this.detailLayer.add(hint);

    this.statusText = this.add
      .text(DETAIL_X, 557, this.launching ? `Opening ${definition.title}…` : '', {
        color: '#ffe3a8',
        fontFamily: UI_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 448 },
      })
      .setOrigin(0.5);
    this.detailLayer.add(this.statusText);
    this.refreshCompactCatalogue();
  }

  private renderRaceGroups(): void {
    const label = this.add
      .text(DETAIL_X, 310, this.raceGroups.length ? 'Choose a Cup' : 'No Cups unlocked yet', {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5);
    this.detailLayer?.add(label);

    if (this.raceGroups.length === 0) {
      this.detailLayer?.add(
        this.add
          .text(
            DETAIL_X,
            428,
            'Meet Nova in your Adventure to start racing.\nThe Grand Final appears after you finish it there.',
            {
              color: ENAMEL_SOFT_INK,
              fontFamily: UI_FONT,
              fontSize: '17px',
              fontStyle: 'bold',
              align: 'center',
              wordWrap: { width: 448 },
            },
          )
          .setOrigin(0.5),
      );
      return;
    }

    this.raceGroups.forEach(({ id, title }, index) => {
      const x =
        DETAIL_X + ((VARIANT_BUTTON_WIDTH + VARIANT_COLUMN_GAP) / 2) * (index % 2 === 0 ? -1 : 1);
      const y = VARIANT_GRID_Y + Math.floor(index / 2) * (VARIANT_BUTTON_HEIGHT + VARIANT_ROW_GAP);
      this.createButton(
        x,
        y,
        VARIANT_BUTTON_WIDTH,
        title,
        `just-games-cup:${id}`,
        () => this.selectRaceGroup(id),
        this.detailLayer,
        true,
        VARIANT_BUTTON_HEIGHT,
        index === this.raceGroupIndex,
      );
    });
    this.detailLayer?.add(
      this.add
        .text(DETAIL_X, 647, '← → choose Cup   •   Enter open', {
          color: ENAMEL_SOFT_INK,
          fontFamily: UI_FONT,
          fontSize: '13px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
  }

  private isRacing(): boolean {
    return this.currentDefinition()?.id === MINI_GAME_IDS.rainbowRunRacing;
  }

  private currentRaceGroup(): JustGamesRaceGroup | undefined {
    return this.isRacing() ? this.raceGroups.find(({ id }) => id === this.raceGroupId) : undefined;
  }

  private selectRaceGroup(id: JustGamesRaceCup | null): void {
    if (this.launching || !this.isRacing()) return;
    if (id !== null) {
      const index = this.raceGroups.findIndex((group) => group.id === id);
      if (index < 0) return;
      this.raceGroupIndex = index;
    }
    this.raceGroupId = id;
    this.selectedVariantIndex = 0;
    this.variantPageIndex = 0;
    this.renderDetails();
  }

  private createVariantButton(
    x: number,
    y: number,
    width: number,
    definition: MiniGameVariantDefinition,
    index: number,
  ): void {
    const surface = this.add.graphics();
    const hitTarget = createUiActionHitTarget(
      this,
      x,
      y,
      width,
      VARIANT_BUTTON_HEIGHT,
      `just-games-variant:${definition.id}`,
    );
    const label = this.add
      .text(x, y, definition.title, {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: width - 14 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    const button: VariantButton = {
      definition,
      globalIndex: index,
      x,
      y,
      width,
      surface,
      hitTarget,
      label,
    };
    const select = () => this.selectVariant(index);
    hitTarget.on('pointerdown', select);
    label.on('pointerdown', select);
    this.variantButtons.push(button);
    this.detailLayer?.add([surface, hitTarget, label]);
    this.renderVariantButton(button, index === this.selectedVariantIndex, x, y, width);
  }

  private renderVariantButtons(): void {
    this.variantButtons.forEach((button) => {
      this.renderVariantButton(
        button,
        button.globalIndex === this.selectedVariantIndex,
        button.x,
        button.y,
        button.width,
      );
    });
  }

  private createVariantPageButton(
    x: number,
    y: number,
    labelText: string,
    name: string,
    onPress: () => void,
  ): void {
    const surface = this.add.graphics();
    drawEnamel(surface, x, y, 60, 52, 'plum', 14);
    const hitTarget = createUiActionHitTarget(this, x, y, 60, 52, name);
    const label = this.add
      .text(x, y - 1, labelText, {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '24px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    hitTarget.on('pointerdown', onPress);
    label.on('pointerdown', onPress);
    this.detailLayer?.add([surface, hitTarget, label]);
  }

  private changeVariantPage(direction: number): void {
    if (this.launching) return;
    const variants = this.visibleVariants(this.currentDefinition());
    const pageCount = Math.ceil(variants.length / VARIANT_PAGE_SIZE);
    if (pageCount <= 1) return;
    this.variantPageIndex = (this.variantPageIndex + direction + pageCount) % pageCount;
    this.selectedVariantIndex = this.variantPageIndex * VARIANT_PAGE_SIZE;
    this.renderDetails();
  }

  private renderVariantButton(
    button: VariantButton,
    selected: boolean,
    x: number,
    y: number,
    width: number,
  ): void {
    button.surface.clear();
    drawEnamel(button.surface, x, y, width, VARIANT_BUTTON_HEIGHT, 'plum', 16, selected);
    button.label.setColor(selected ? '#ffe3a8' : ENAMEL_INK);
  }

  private createButton(
    x: number,
    y: number,
    width: number,
    labelText: string,
    name: string,
    onPress: () => void,
    parent: Phaser.GameObjects.Container | null = null,
    enabled = true,
    height = 60,
    highlighted = false,
  ): void {
    const surface = this.add.graphics();
    const primary = name === 'just-games-play';
    drawEnamel(surface, x, y, width, height, primary ? 'gold' : 'plum', 17, highlighted);
    const hitTarget = createUiActionHitTarget(this, x, y, width, height, name);
    const label = this.add
      .text(x, y, labelText, {
        color: primary ? '#35243c' : ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: width - 14 },
      })
      .setOrigin(0.5);
    if (enabled) {
      label.setInteractive({ useHandCursor: true });
      hitTarget.on('pointerdown', onPress);
      label.on('pointerdown', onPress);
    } else {
      hitTarget.disableInteractive();
      label.setAlpha(0.65);
    }
    parent?.add([surface, hitTarget, label]);
  }

  private currentDefinition(): MiniGameDefinition | undefined {
    return this.definitions[this.selectedGameIndex];
  }

  private visibleVariants(definition: MiniGameDefinition | undefined): MiniGameVariantDefinition[] {
    if (definition?.id === MINI_GAME_IDS.rainbowRunRacing) {
      return this.currentRaceGroup()?.variants ?? [];
    }
    return definition?.variants.filter((variant) => variant.justGamesVisible) ?? [];
  }

  private selectPreviousGame(): void {
    this.moveGameSelection(-1);
  }

  private selectNextGame(): void {
    this.moveGameSelection(1);
  }

  private moveGameSelection(direction: number): void {
    if (this.launching || this.definitions.length === 0) return;
    this.hoveredGameIndex = null;
    this.selectGame(
      (this.selectedGameIndex + direction + this.definitions.length) % this.definitions.length,
    );
  }

  private selectPreviousVariant(): void {
    this.moveVariantSelection(-1);
  }

  private selectNextVariant(): void {
    this.moveVariantSelection(1);
  }

  private moveVariantSelection(direction: number): void {
    if (this.isRacing() && !this.currentRaceGroup()) {
      if (this.raceGroups.length < 2) return;
      this.raceGroupIndex =
        (this.raceGroupIndex + direction + this.raceGroups.length) % this.raceGroups.length;
      this.renderDetails();
      return;
    }
    const variants = this.visibleVariants(this.currentDefinition());
    if (variants.length < 2) return;
    this.selectVariant((this.selectedVariantIndex + direction + variants.length) % variants.length);
  }

  private selectVariant(index: number): void {
    if (this.launching) return;
    if (!this.visibleVariants(this.currentDefinition())[index]) return;
    this.selectedVariantIndex = index;
    const nextPage = Math.floor(index / VARIANT_PAGE_SIZE);
    if (nextPage !== this.variantPageIndex) {
      this.variantPageIndex = nextPage;
      this.renderDetails();
    } else {
      this.renderVariantButtons();
      this.refreshCompactCatalogue();
    }
  }

  private refreshCompactCatalogue(): void {
    const game = this.currentDefinition();
    if (!game) return;
    const variants = this.visibleVariants(game);
    this.compactCatalogue?.render({
      games: this.definitions,
      game,
      variants,
      variant: variants[this.selectedVariantIndex],
      raceGroups: this.isRacing() ? this.raceGroups : undefined,
      raceGroup: this.currentRaceGroup(),
      status: this.statusText?.text ?? '',
      busy: this.launching,
    });
  }

  private playFromKeyboard(): void {
    if (document.activeElement?.closest('.compact-game-catalogue')) return;
    if (this.isRacing() && !this.currentRaceGroup()) {
      const choice = this.raceGroups[this.raceGroupIndex];
      if (choice) this.selectRaceGroup(choice.id);
      return;
    }
    void this.playSelectedGame();
  }

  private async playSelectedGame(): Promise<void> {
    if (this.launching) return;
    const definition = this.currentDefinition();
    if (!definition) return;

    const variant = this.visibleVariants(definition)[this.selectedVariantIndex];
    if (this.isRacing() && !variant) return;
    this.launching = true;
    this.renderDetails();

    try {
      const result = await launchMiniGame(this, {
        gameId: definition.id,
        source: 'just-games',
        ...(variant ? { variantId: variant.id } : {}),
        returnTarget: { sceneKey: 'JustGamesScene', mode: 'resume' },
      });
      if (result.status !== 'launched') {
        this.launching = false;
        this.renderDetails();
        this.statusText?.setText(
          result.status === 'already-active'
            ? 'That game is already open.'
            : 'The game could not open just now.',
        );
        this.refreshCompactCatalogue();
      }
    } catch {
      this.launching = false;
      this.refreshRaceGroups();
      this.renderDetails();
      this.statusText?.setText('The game could not open just now. Try again.');
      this.refreshCompactCatalogue();
    }
  }

  private refreshRaceGroups(): void {
    const read = getBrowserSaveService().loadWithResult({ repairStorage: false });
    this.raceGroups = getJustGamesRaceGroups(read.save, justGamesRacePreviewEnabled());
    if (!this.raceGroups.some(({ id }) => id === this.raceGroupId)) {
      this.raceGroupId = null;
      if (this.isRacing()) this.selectedVariantIndex = 0;
    }
    this.raceGroupIndex = Math.min(this.raceGroupIndex, Math.max(0, this.raceGroups.length - 1));
  }

  private handlePause(): void {
    this.sys.setVisible(false);
    this.compactCatalogue?.setActive(false);
  }

  private handleResume(): void {
    // DOM KeyboardEvent.timeStamp uses the same monotonic clock as performance.now().
    // Do not let the ESC that dismissed the mini-game also dismiss this menu.
    this.lastResumedAtMs = performance.now();
    this.launching = false;
    this.sys.setVisible(true);
    this.compactCatalogue?.setActive(true);
    this.refreshRaceGroups();
    this.renderSelection();
  }

  private handleEscape(event: KeyboardEvent): void {
    if (event.timeStamp <= this.lastResumedAtMs || this.compactCatalogue?.goBack()) return;
    if (this.currentRaceGroup()) {
      this.selectRaceGroup(null);
      return;
    }
    this.returnToTitle();
  }

  private returnToTitle(): void {
    if (this.launching || !this.scene.isActive()) return;
    this.scene.start('TitleScene');
  }
}
