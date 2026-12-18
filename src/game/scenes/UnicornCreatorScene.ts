import { formatShimmers } from '../economy/formatShimmers';
import { applyShimmerSpendToSave } from '../economy/ShimmerEconomyService';
import { SALON_COST } from '../economy/ServicePrices';
import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import {
  DEFAULT_UNICORN_APPEARANCE,
  DEFAULT_UNICORN_NAME,
  parseUnicornAppearance,
  type UnicornAppearance,
} from '../player/UnicornAppearance';
import {
  drawUnicornAppearance,
  fitUnicornArtwork,
  unicornAppearanceBounds,
} from '../player/UnicornAppearanceRenderer';
import { getBrowserSaveService } from '../save/browserSaveService';
import { applySalonStyle, createUnicornProfile, hasNamedUnicorn } from '../save/profileRedesign';
import type { SaveGame } from '../save/saveSchema';
import {
  CreatorDraft,
  type CreatorAppearanceKey,
  type CreatorCategoryId,
  type CreatorService,
} from '../ui/CreatorProgressiveModel';
import { LandscapeCreatorProgressiveManager } from '../ui/LandscapeCreatorProgressiveManager';
import { drawEnamel, ENAMEL_INK } from '../ui/UiEnamel';
import { createUiActionHitTarget } from '../ui/UiPrimitives';
import { UI_COLOURS, UI_FONT } from '../ui/uiTheme';

const RANDOM_NAMES = [
  'Starlight',
  'Moonbeam',
  'Twinkle',
  'Blossom',
  'Sparkle',
  'Nova',
  'Daisy',
  'Comet',
  'Rosie',
  'Skydrop',
];
const PAINTED_PREVIEW_KEY = 'painted-creator-preview';
const NAME_INPUT_X = 325;
const NAME_INPUT_Y = 153;
const NAME_INPUT_WIDTH = 300;
const NAME_INPUT_HEIGHT = 48;

export class UnicornCreatorScene extends Phaser.Scene {
  private save: SaveGame | null = null;
  private startedWithoutSave = false;
  private draft = new CreatorDraft(DEFAULT_UNICORN_APPEARANCE, false);
  private preview: Phaser.GameObjects.Graphics | null = null;
  private paintedPreview: Phaser.GameObjects.Image | null = null;
  private previewRevision = 0;
  private nameInput: HTMLInputElement | null = null;
  private statusText: Phaser.GameObjects.Text | null = null;
  private profileLabel: Phaser.GameObjects.Text | null = null;
  private landscapeControls: LandscapeCreatorProgressiveManager | null = null;
  private renameButton: HTMLButtonElement | null = null;

  public constructor() {
    super('UnicornCreatorScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public service?: 'salon';

  public allowsCategory(id: CreatorCategoryId): boolean {
    if (this.service === 'salon') return id === 'mane' || id === 'tail';
    return true;
  }

  public create(data: { service?: CreatorService } = {}): void {
    this.service = data.service === 'salon' ? data.service : undefined;
    if (data.service) this.sys.settings.data = {};
    const saveService = getBrowserSaveService();
    const loaded = saveService.loadWithResult();
    if (loaded.status !== 'loaded' && loaded.status !== 'empty') {
      this.scene.start('TitleScene');
      return;
    }
    this.startedWithoutSave = loaded.status === 'empty';
    this.save = loaded.save ?? saveService.createNewGame();
    // A direct link or stale scene launch must never reopen the full maker for a saved player.
    if (hasNamedUnicorn(this.save) !== Boolean(this.service) || (data.service && !this.service)) {
      this.scene.start('TitleScene');
      return;
    }
    this.draft = new CreatorDraft(
      parseUnicornAppearance(this.save.profile.appearance),
      Boolean(this.service),
      this.service,
    );

    this.input.keyboard?.disableGlobalCapture();

    this.cameras.main.setBackgroundColor('#251a34');
    const backdrop = this.add.graphics();
    backdrop.fillStyle(0x31203f).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    backdrop.fillStyle(0x705087, 0.17).fillEllipse(295, 248, 1040, 590);
    backdrop.fillStyle(0x6f4e86, 0.12).fillEllipse(1100, 575, 850, 540);
    backdrop.lineStyle(1, 0xd8abd9, 0.36).lineBetween(477, 100, 803, 100);
    backdrop
      .fillStyle(0xffdfa3, 0.94)
      .fillTriangle(640, 94, 646, 100, 634, 100)
      .fillTriangle(640, 106, 646, 100, 634, 100);

    for (const [x, y, size, alpha] of [
      [92, 165, 22, 0.62],
      [548, 210, 16, 0.48],
      [110, 555, 15, 0.42],
      [515, 540, 20, 0.54],
      [1180, 92, 17, 0.44],
    ] as const) {
      this.add
        .text(x, y, '✦', {
          color: '#fff3ae',
          fontFamily: UI_FONT,
          fontSize: `${size}px`,
        })
        .setAlpha(alpha)
        .setDepth(1);
    }

    const unicornName = this.save.profile.name ?? DEFAULT_UNICORN_NAME;
    const title = this.service ? 'The Mane Attraction' : 'Make Your Unicorn';
    this.add
      .text(GAME_WIDTH / 2, 28, title, {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '43px',
        fontStyle: 'bold',
        shadow: { color: '#180d24', offsetY: 3, blur: 5, fill: true },
      })
      .setName('creator-heading')
      .setOrigin(0.5, 0)
      .setDepth(20);

    this.statusText = this.add
      .text(GAME_WIDTH / 2, 114, '', {
        color: '#fff0c9',
        fontFamily: UI_FONT,
        fontSize: '14px',
        fontStyle: 'bold',
      })
      .setName('creator-status')
      .setOrigin(0.5)
      .setDepth(20);

    const previewFrame = this.add.graphics().setDepth(2);
    drawEnamel(previewFrame, 325, 390, 500, 530, 'panel', 30);
    drawEnamel(previewFrame, 325, 375, 460, 380, 'pearl', 23);
    previewFrame
      .fillStyle(0xfff7e8, 0.38)
      .fillEllipse(325, 375, 357, 316)
      .lineStyle(1, 0xb990c5, 0.28)
      .strokeEllipse(325, 375, 370, 325)
      .fillStyle(0x76558d, 0.11)
      .fillEllipse(325, 524, 236, 24);
    if (this.service === 'salon') {
      const station = this.add.graphics().setDepth(3).setName('salon-styling-station');
      station.lineStyle(6, 0xdfab69).strokeRoundedRect(116, 197, 418, 346, 96);
      station.lineStyle(3, 0xffefc7).strokeRoundedRect(123, 204, 404, 332, 91);
      station.fillStyle(0x975673).fillRoundedRect(223, 506, 204, 44, 19);
      station.fillStyle(0xe899b0).fillRoundedRect(229, 504, 192, 23, 11);
      for (const x of [95, 555]) {
        station.fillStyle(0x89516e).fillRoundedRect(x - 35, 463, 70, 68, 10);
        station.fillStyle(0xffcb91).fillRoundedRect(x - 37, 455, 74, 12, 6);
        for (const side of [-1, 1]) {
          const cx = x + side * 15;
          station.fillStyle(0x9c6481).fillRect(cx - 5, 421, 10, 17);
          station.fillStyle(side < 0 ? 0x5ecac9 : 0xc583dd).fillCircle(cx, 445, 12);
          station.fillStyle(0xffffff, 0.8).fillCircle(cx - 3, 441, 3);
        }
      }
    }
    this.profileLabel = this.add
      .text(325, 153, unicornName, {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '26px',
        fontStyle: 'bold',
      })
      .setName('creator-profile-label')
      .setOrigin(0.5)
      .setDepth(5);
    this.fitDisplayedName();

    const optionsFrame = this.add.graphics().setDepth(2);
    drawEnamel(optionsFrame, 940, 390, 610, 530, 'panel', 30);
    optionsFrame
      .lineStyle(1, 0xd2aede, 0.44)
      .lineBetween(658, 254, 1222, 254)
      .lineBetween(658, 581, 1222, 581);
    const art = getPaintedUnicornArt(this);
    if (art) {
      art.paintUnicornTexture(this, PAINTED_PREVIEW_KEY, this.draft.appearance, 'idle', 2);
      this.paintedPreview = this.add
        .image(325, 375, PAINTED_PREVIEW_KEY)
        .setDisplaySize(450, 372)
        .setName('painted-unicorn-preview')
        .setDepth(6);
    } else {
      this.preview = this.add.graphics().setDepth(6);
    }
    if (!this.service) {
      this.createNameInput(unicornName);
      this.createRenameButton();
    }

    if (this.service) {
      this.createActionButton(
        174,
        607,
        142,
        'Surprise!',
        () => this.randomise(),
        false,
        'surprise',
      );
      this.createActionButton(
        325,
        607,
        142,
        'Restore Saved',
        () => this.restoreSavedProfile(),
        false,
        'restore-saved',
      );
      this.createActionButton(
        476,
        607,
        142,
        'Reset',
        () => this.useDefaultLook(),
        false,
        'default',
      );
      this.createActionButton(785, 612, 210, '← Back', () => this.cancelEdit(), false, 'cancel');
      this.createActionButton(
        1080,
        612,
        275,
        `Pay ${formatShimmers(SALON_COST)}`,
        () => this.saveAndEnter(),
        true,
        'save-changes',
      );
    } else {
      this.createActionButton(
        205,
        605,
        220,
        'Surprise Me!',
        () => this.randomise(),
        false,
        'surprise',
      );
      this.createActionButton(455, 605, 180, 'Reset', () => this.useDefault(), false, 'default');
      this.createActionButton(
        785,
        612,
        210,
        '← Back',
        () => this.scene.start('TitleScene'),
        false,
        'back',
      );
      this.createActionButton(
        1080,
        612,
        275,
        'Looks Good! ✨',
        () => this.saveAndEnter(),
        true,
        'confirm-new',
      );
    }

    this.redraw();
    this.landscapeControls = new LandscapeCreatorProgressiveManager(this);

    this.scale.on('resize', this.positionNameInput, this);
    globalThis.addEventListener?.('resize', this.positionNameInput);
    globalThis.requestAnimationFrame?.(() => this.positionNameInput());

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.positionNameInput, this);
      globalThis.removeEventListener?.('resize', this.positionNameInput);
      this.nameInput?.remove();
      this.renameButton?.remove();
      this.renameButton = null;
      this.nameInput = null;
      this.input.keyboard?.enableGlobalCapture();
      this.preview = null;
      this.paintedPreview = null;
      if (this.textures.exists(PAINTED_PREVIEW_KEY)) this.textures.remove(PAINTED_PREVIEW_KEY);
      this.statusText = null;
      this.landscapeControls = null;
    });
  }

  private createNameInput(initialValue: string): void {
    const container = document.getElementById('game-container');
    if (!container) {
      throw new Error('Creator requires #game-container for name entry.');
    }

    const input = document.createElement('input');
    input.className = 'unicorn-name-input';
    input.value = initialValue;
    input.maxLength = 16;
    input.placeholder = DEFAULT_UNICORN_NAME;
    input.setAttribute('aria-label', 'Your unicorn name');
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Enter') {
        event.preventDefault();
        input.blur();
      }
    });
    input.addEventListener('keyup', (event) => event.stopPropagation());
    input.addEventListener('input', () => {
      this.syncDisplayedName(input.value);
    });
    input.addEventListener('blur', () => {
      input.style.visibility = 'hidden';
      input.style.pointerEvents = 'none';
      this.profileLabel?.setVisible(true);
    });
    container.append(input);
    input.style.visibility = 'hidden';
    input.style.pointerEvents = 'none';
    this.nameInput = input;

    this.positionNameInput();
  }

  private createRenameButton(): void {
    const container = document.getElementById('game-container');
    if (!container) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'creator-landscape-rename-button';
    button.setAttribute('aria-label', 'Change unicorn name');
    button.textContent = '✎';
    button.addEventListener('click', () => this.openNameEditor());
    container.append(button);
    this.renameButton = button;
    this.positionNameInput();
  }

  private openNameEditor(): void {
    if (!this.nameInput) return;
    this.profileLabel?.setVisible(false);
    this.nameInput.style.visibility = 'visible';
    this.nameInput.style.pointerEvents = 'auto';
    this.nameInput.focus();
    this.nameInput.select();
  }

  private syncDisplayedName(value: string): void {
    this.profileLabel?.setText(value || DEFAULT_UNICORN_NAME);
    this.fitDisplayedName();
    this.positionNameInput();
  }

  private fitDisplayedName(): void {
    if (!this.profileLabel) return;
    this.profileLabel.setFontSize(26);
    if (this.profileLabel.displayWidth > 270) {
      this.profileLabel.setFontSize(
        Math.max(18, Math.floor((26 * 270) / this.profileLabel.displayWidth)),
      );
    }
  }

  private positionNameInput = (): void => {
    if (!this.nameInput) {
      return;
    }

    const container = document.getElementById('game-container');
    const canvas = this.game.canvas;
    if (!container || !canvas) {
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const scaleX = canvasRect.width / GAME_WIDTH;
    const scaleY = canvasRect.height / GAME_HEIGHT;
    const left = canvasRect.left - containerRect.left + NAME_INPUT_X * scaleX;
    const top = canvasRect.top - containerRect.top + NAME_INPUT_Y * scaleY;

    this.nameInput.style.left = `${left}px`;
    this.nameInput.style.top = `${top}px`;
    this.nameInput.style.width = `${NAME_INPUT_WIDTH * scaleX}px`;
    this.nameInput.style.height = `${NAME_INPUT_HEIGHT * scaleY}px`;
    this.nameInput.style.fontSize = `${Math.max(14, 20 * Math.min(scaleX, scaleY))}px`;
    this.nameInput.style.borderWidth = `${Math.max(2, 4 * Math.min(scaleX, scaleY))}px`;
    if (this.renameButton) {
      const labelWidth = this.profileLabel?.displayWidth ?? 150;
      const buttonX = 325 + labelWidth / 2 + 14;
      this.renameButton.style.left = `${canvasRect.left - containerRect.left + buttonX * scaleX}px`;
      this.renameButton.style.top = `${canvasRect.top - containerRect.top + 132 * scaleY}px`;
      this.renameButton.style.width = `${Math.max(38, 42 * scaleX)}px`;
      this.renameButton.style.height = `${Math.max(38, 42 * scaleY)}px`;
    }
  };

  private createActionButton(
    x: number,
    y: number,
    width: number,
    label: string,
    action: () => void,
    primary = false,
    name = label.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  ): void {
    const footerAction = ['back', 'cancel', 'save-changes', 'confirm-new'].includes(name);
    const height = footerAction ? 56 : 64;
    const surface = this.add.graphics().setDepth(19).setName(`creator-action-${name}-surface`);
    const paint = (focused = false) => {
      drawEnamel(surface.clear(), x, y, width, height, primary ? 'gold' : 'plum', 17, focused);
    };
    paint();
    const button = createUiActionHitTarget(
      this,
      x,
      y,
      width,
      height,
      `creator-action-${name}`,
    ).setDepth(20);
    const hasIcon = width >= 180 && (name === 'surprise' || name === 'default');
    this.add
      .text(x + (hasIcon ? 14 : 0), y, label, {
        color: primary ? UI_COLOURS.ink : ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: primary ? '22px' : width < 165 ? '15px' : '18px',
        fontStyle: 'bold',
        align: 'center',
      })
      .setName(`creator-action-${name}-label`)
      .setOrigin(0.5)
      .setDepth(21);
    if (hasIcon) {
      const icon = this.add.graphics().setDepth(21).setName(`creator-action-${name}-icon`);
      if (name === 'surprise') {
        icon.fillStyle(0xffe1a1, 1);
        icon.fillRoundedRect(x - 77, y - 12, 24, 24, 5);
        icon.fillStyle(0x432b58, 1);
        for (const [dx, dy] of [
          [-70, -5],
          [-60, 5],
          [-60, -5],
          [-70, 5],
        ] as const)
          icon.fillCircle(x + dx, y + dy, 2.2);
      } else {
        icon.lineStyle(4, 0xffe1a1, 1);
        icon.beginPath();
        // One smooth, deliberately open loop. A solid arrowhead continues the
        // tangent at the end of the arc so the icon stays legible at phone scale.
        icon.arc(x - 63, y, 11, 0.7, 5.25, false);
        icon.strokePath();
        icon.fillStyle(0xffe1a1, 1);
        icon.fillTriangle(x - 57, y - 10, x - 47, y - 8, x - 54, y - 1);
      }
    }
    button.on('pointerover', () => paint(true));
    button.on('pointerout', () => paint());
    button.on('pointerdown', action);
  }

  private randomise(): void {
    this.draft.randomise();
    if (this.nameInput && !this.service) {
      this.nameInput.value = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
      this.syncDisplayedName(this.nameInput.value);
    }
    this.redraw();
    this.setStatus(
      this.service
        ? 'Try this mane and tail together!'
        : 'A surprise look! Save it only if it feels right.',
    );
  }

  private useDefault(): void {
    this.draft.resetToDefault();
    if (this.nameInput) {
      this.nameInput.value = DEFAULT_UNICORN_NAME;
      this.syncDisplayedName(this.nameInput.value);
    }
    this.redraw();
    this.setStatus('Back to the classic Starlight look.');
  }

  private useDefaultLook(): void {
    this.draft.resetToDefault();
    this.redraw();
    this.setStatus('Classic mane and tail restored.');
  }

  private restoreSavedProfile(): void {
    if (!this.save) {
      return;
    }
    this.draft.restoreOriginal();
    if (this.nameInput) {
      this.nameInput.value = this.save.profile.name ?? DEFAULT_UNICORN_NAME;
      this.syncDisplayedName(this.nameInput.value);
    }
    this.redraw();
    this.setStatus('Back to the saved look. Your adventure has not changed.');
  }

  private cancelEdit(): void {
    if (!this.service) {
      return;
    }
    this.leaveCreator();
  }

  private leaveCreator(): void {
    if (this.service === 'salon') {
      this.scene.start('VillageInteriorScene', { service: 'salon' });
    } else {
      this.scene.start('MoonflowerGladeScene');
    }
  }

  private setStatus(message: string, error = false): void {
    this.statusText
      ?.setText(message)
      .setColor(error ? '#ffd4df' : '#fff0c9')
      .setVisible(error);
  }

  private redraw(): void {
    if (this.paintedPreview) {
      getPaintedUnicornArt(this)?.paintUnicornTexture(
        this,
        PAINTED_PREVIEW_KEY,
        this.draft.appearance,
        'idle',
        2,
      );
      this.previewRevision += 1;
    } else if (this.preview) {
      this.preview.clear();
      this.preview.setPosition(0, 0).setScale(1);
      drawUnicornAppearance(this.preview, 0, 0, this.draft.appearance, 1);
      fitUnicornArtwork(
        this.preview,
        unicornAppearanceBounds(),
        { x: 108, y: 205, width: 434, height: 344 },
        2.05,
      );
    }

    this.landscapeControls?.refresh();
  }

  public creatorAppearance(): UnicornAppearance {
    return this.draft.appearance;
  }

  public creatorValue(key: CreatorAppearanceKey): string {
    return this.draft.value(key) ?? DEFAULT_UNICORN_APPEARANCE[key];
  }

  public creatorPortraitPreview(): { source: HTMLCanvasElement; revision: number } | null {
    if (!this.paintedPreview) return null;
    const texture = this.paintedPreview.texture as Phaser.Textures.CanvasTexture;
    return { source: texture.getCanvas(), revision: this.previewRevision };
  }

  public creatorChoiceSelected(key: CreatorAppearanceKey, value: string): boolean {
    return this.creatorValue(key) === value;
  }

  public creatorSelect(key: CreatorAppearanceKey, value: string): void {
    if (this.service && (key === 'marking' || key === 'markingColour')) {
      this.setStatus('Your marking stays with you throughout your adventure.');
      return;
    }
    const next = parseUnicornAppearance({ ...this.draft.appearance, [key]: value });
    this.draft.set(key, next[key]);
    this.redraw();
    this.events.emit('creator-choice-selected');
  }

  private saveAndEnter(): void {
    if (!this.save) {
      return;
    }

    if (!this.service) {
      const warning =
        'Your marking is part of what makes your unicorn unique. Choose carefully, because it will stay with you throughout your adventure!';
      if (!window.confirm(warning)) return;
    }
    const service = getBrowserSaveService();
    // Use the latest balance and profile, and reject an editor left open across a reset.
    const loaded = service.loadWithResult();
    const current = loaded.status === 'empty' && this.startedWithoutSave ? this.save : loaded.save;
    if (
      !current ||
      current.createdAt !== this.save.createdAt ||
      hasNamedUnicorn(current) !== Boolean(this.service)
    ) {
      this.setStatus('Your adventure has changed. Please go back and try again.', true);
      return;
    }
    const nextSave = this.service
      ? applySalonStyle(current, this.draft.appearance)
      : createUnicornProfile(current, this.nameInput?.value ?? '', this.draft.appearance);
    if (nextSave === current) {
      this.setStatus('Choose a new style or go back for free.', true);
      return;
    }
    const paid = this.service ? applyShimmerSpendToSave(nextSave, SALON_COST) : nextSave;
    if (!paid) {
      this.setStatus('You need more Shimmers.', true);
      return;
    }
    const result = service.saveWithResult(paid);
    if (result.status !== 'saved') {
      this.setStatus(
        this.service
          ? 'Could not save changes. Your previous unicorn and adventure are still safe.'
          : 'Could not save your unicorn yet. Try again before entering the valley.',
        true,
      );
      return;
    }

    this.save = result.save;
    this.leaveCreator();
  }
}
