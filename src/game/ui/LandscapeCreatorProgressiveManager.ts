import Phaser from 'phaser';
import '../../creatorPortraitControls.css';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import {
  ACCESSORIES,
  BODY_COLOURS,
  EYE_COLOURS,
  HAIR_COLOURS,
  HORN_STYLES,
  MANE_STYLES,
  MARKINGS,
  MARKING_COLOURS,
  colourValue,
  isCustomColour,
  TAIL_STYLES,
  type UnicornAppearance,
} from '../player/UnicornAppearance';
import {
  drawUnicornComponent,
  fitUnicornArtwork,
  unicornComponentBounds,
  type UnicornComponent,
} from '../player/UnicornAppearanceRenderer';
import { CanvasDomOverlayBridge } from './CanvasDomOverlayBridge';
import { CREATOR_CATEGORIES, type CreatorCategoryId } from './CreatorProgressiveModel';
import { drawEnamel, ENAMEL_INK } from './UiEnamel';
import { createUiActionHitTarget } from './UiPrimitives';
import { UI_COLOURS, UI_FONT } from './uiTheme';

interface CreatorOwner extends Phaser.Scene {
  creatorValue(key: keyof UnicornAppearance): string;
  creatorSelect(key: keyof UnicornAppearance, value: string): void;
  creatorAppearance(): UnicornAppearance;
}

type Choice = { id: string; label: string; value?: number };
type CategoryConfig = {
  key: keyof UnicornAppearance;
  title: string;
  choices: readonly Choice[];
  colours?: { key: keyof UnicornAppearance; title: string; choices: readonly Choice[] };
};

const CONFIG: Record<CreatorCategoryId, CategoryConfig[]> = {
  colours: [
    { key: 'bodyColour', title: 'Body colour', choices: BODY_COLOURS },
    { key: 'eyeColour', title: 'Eye colour', choices: EYE_COLOURS },
  ],
  mane: [
    {
      key: 'maneStyle',
      title: 'Choose a mane',
      choices: MANE_STYLES,
      colours: { key: 'maneColour', title: 'Mane colour', choices: HAIR_COLOURS },
    },
  ],
  tail: [
    {
      key: 'tailStyle',
      title: 'Choose a tail',
      choices: TAIL_STYLES,
      colours: { key: 'tailColour', title: 'Tail colour', choices: HAIR_COLOURS },
    },
  ],
  horn: [{ key: 'hornStyle', title: 'Choose a horn', choices: HORN_STYLES }],
  markings: [
    {
      key: 'marking',
      title: 'Choose a marking',
      choices: MARKINGS,
      colours: { key: 'markingColour', title: 'Marking colour', choices: MARKING_COLOURS },
    },
  ],
  accessories: [{ key: 'accessory', title: 'Choose an accessory', choices: ACCESSORIES }],
};

export class LandscapeCreatorProgressiveManager {
  private readonly categoryButtons = new Map<
    CreatorCategoryId,
    { surface: Phaser.GameObjects.Graphics; label: Phaser.GameObjects.Text }
  >();
  private readonly content: Phaser.GameObjects.GameObject[] = [];
  private active: CreatorCategoryId = 'colours';
  private readonly colourOverlay: CanvasDomOverlayBridge | null;
  private readonly colourDisposers: (() => void)[] = [];

  public constructor(private readonly scene: CreatorOwner) {
    const host = document.getElementById('game-container');
    this.colourOverlay = host ? new CanvasDomOverlayBridge(scene.game, host) : null;
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.colourOverlay?.destroy());
    this.createCategoryNavigation();
    this.refresh();
  }

  public refresh(): void {
    this.showCategory(this.active);
  }

  private createCategoryNavigation(): void {
    CREATOR_CATEGORIES.forEach((definition, index) => {
      // The options panel's inner rectangle is x=650..1230. Keep the complete
      // group centred on x=940 rather than centring its first two columns.
      const x = 752 + (index % 3) * 188;
      const y = 168 + Math.floor(index / 3) * 55;
      const button = createUiActionHitTarget(
        this.scene,
        x,
        y,
        172,
        50,
        `creator-category-${definition.id}`,
      ).setDepth(30);
      const surface = this.scene.add.graphics({ x, y }).setDepth(29);
      const label = this.scene.add
        .text(x, y, definition.label, {
          color: ENAMEL_INK,
          fontFamily: UI_FONT,
          fontSize: '16px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(31);
      button.on('pointerover', () => this.applyCategoryStyles(definition.id));
      button.on('pointerout', () => this.applyCategoryStyles());
      button.on('pointerdown', () => this.showCategory(definition.id));
      this.categoryButtons.set(definition.id, { surface, label });
    });
  }

  private showCategory(category: CreatorCategoryId): void {
    this.active = category;
    for (const dispose of this.colourDisposers.splice(0)) dispose();
    for (const object of this.content) object.destroy();
    this.content.length = 0;
    this.applyCategoryStyles();
    const configs = CONFIG[category];
    if (category === 'colours') this.renderColourGroups(configs);
    else this.renderStyleGroup(configs[0]);
  }

  private applyCategoryStyles(hovered?: CreatorCategoryId): void {
    for (const [id, { surface, label }] of this.categoryButtons) {
      const selected = id === this.active;
      surface.clear();
      drawEnamel(surface, 0, 0, 172, 50, selected ? 'gold' : 'plum', 15, id === hovered);
      label.setColor(selected ? UI_COLOURS.ink : ENAMEL_INK);
    }
  }

  private renderColourGroups(groups: CategoryConfig[]): void {
    // Treat Body and Eye as one balanced group between the tabs and footer.
    groups.forEach((group, index) => {
      this.renderSwatches(group.key, group.title, group.choices, 350 + index * 120);
    });
  }

  private renderStyleGroup(group: CategoryConfig): void {
    this.addText(666, 278, group.title, '20px');
    const count = group.choices.length;
    const columns = count > 6 ? 4 : 3;
    const width = columns === 4 ? 126 : 166;
    const gap = columns === 4 ? 137 : 181;
    const component = group.key as UnicornComponent;
    const painter = getPaintedUnicornArt(this.scene);
    const base = this.scene.creatorAppearance();
    group.choices.forEach((choice, index) => {
      const x = (columns === 4 ? 715 : 750) + (index % columns) * gap;
      const y = 354 + Math.floor(index / columns) * 104;
      const selected = this.scene.creatorValue(group.key) === choice.id;
      const surface = this.scene.add.graphics().setDepth(32);
      drawEnamel(surface, x, y, width, 96, selected ? 'gold' : 'pearl', 18, selected);
      if (component === 'marking' && painter && choice.id !== 'none') {
        surface
          .fillStyle(
            colourValue(BODY_COLOURS, base.bodyColour),
          )
          .fillRoundedRect(x - 29, y - 34, 58, 44, 14);
      }
      const card = createUiActionHitTarget(
        this.scene,
        x,
        y,
        width,
        96,
        `creator-card-${group.key}-${choice.id}`,
      ).setDepth(32);
      const variant = { ...base, [component]: choice.id };
      const art =
        painter?.addPaintedComponent(this.scene, component, variant, x, y) ??
        this.drawFallbackComponent(component, variant, x, y, width);
      art.setName(`creator-card-art-${component}-${choice.id}`).setDepth(33);
      const label = this.scene.add
        .text(x, y + 34, `${selected ? '✓ ' : ''}${choice.label}`, {
          color: UI_COLOURS.ink,
          fontFamily: UI_FONT,
          fontSize: '13px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setName(`creator-card-label-${group.key}-${choice.id}`)
        .setDepth(34);
      card.on('pointerdown', () => {
        this.scene.creatorSelect(group.key, choice.id);
      });
      this.content.push(surface, card, art, label);
    });
    if (group.colours && (component !== 'marking' || base.marking !== 'none')) {
      this.renderSwatches(group.colours.key, group.colours.title, group.colours.choices, 548);
    }
  }

  private drawFallbackComponent(
    component: UnicornComponent,
    appearance: UnicornAppearance,
    x: number,
    y: number,
    width: number,
  ): Phaser.GameObjects.Graphics {
    const graphics = this.scene.add.graphics();
    drawUnicornComponent(graphics, component, 0, 0, appearance, 1);
    const accessory = component === 'accessory';
    fitUnicornArtwork(graphics, unicornComponentBounds(component, appearance), {
      x: x - width / 2 + (accessory ? 13 : 9),
      y: y - 48 + (accessory ? 11 : 7),
      width: width - (accessory ? 26 : 18),
      height: accessory ? 48 : 58,
    });
    return graphics;
  }

  private renderSwatches(
    key: keyof UnicornAppearance,
    title: string,
    choices: readonly Choice[],
    y: number,
  ): void {
    this.addText(660, y - 31, title, '17px');
    this.renderCustomColour(key, title, choices, y);
    // The ninth coat swatch fits inside the options panel without shrinking the touch targets.
    const startX = choices.length > 8 ? 795 : 837;
    choices.forEach((choice, index) => {
      const x = startX + index * 51;
      const selected = this.scene.creatorValue(key) === choice.id;
      const swatch = this.scene.add
        .circle(x, y, 24, choice.value ?? 0x9b65b5, 1)
        .setName(`creator-card-${String(key)}-${choice.id}`)
        .setStrokeStyle(selected ? 6 : 3, selected ? 0xffdc8b : 0xe4cfee, 1)
        .setInteractive({ useHandCursor: true })
        .setDepth(33);
      swatch.on('pointerdown', () => {
        this.scene.creatorSelect(key, choice.id);
      });
      this.content.push(swatch);
      if (selected) {
        const check = this.scene.add.graphics().setDepth(34);
        check.fillStyle(0xffe4a8).fillCircle(x + 17, y + 17, 9);
        check.lineStyle(2, 0x432b58).beginPath();
        check
          .moveTo(x + 13, y + 17)
          .lineTo(x + 16, y + 20)
          .lineTo(x + 21, y + 14)
          .strokePath();
        this.content.push(check);
      }
    });
  }

  private renderCustomColour(
    key: keyof UnicornAppearance,
    title: string,
    choices: readonly Choice[],
    y: number,
  ): void {
    if (!this.colourOverlay) return;
    const current = this.scene.creatorValue(key);
    const palette = choices.filter(
      (choice): choice is Choice & { value: number } => choice.value !== undefined,
    );
    const input = document.createElement('input');
    input.type = 'color';
    input.className = 'creator-landscape-custom-colour';
    input.dataset.creatorCustomColour = key;
    input.setAttribute('aria-label', `Custom ${title.toLowerCase()}`);
    input.title = `Custom ${title.toLowerCase()}`;
    input.value = `#${colourValue(palette, current).toString(16).padStart(6, '0')}`;
    input.classList.toggle('is-selected', isCustomColour(current));
    input.addEventListener('keydown', (event) => event.stopPropagation());
    input.addEventListener('keyup', (event) => event.stopPropagation());
    input.addEventListener('change', () => this.scene.creatorSelect(key, input.value));
    this.colourDisposers.push(
      this.colourOverlay.register(input, () => ({
        x: 660,
        y: y - 14,
        width: 108,
        height: 43,
        minCssWidth: 44,
        minCssHeight: 40,
      })),
    );
  }

  private addText(x: number, y: number, value: string, size: string): void {
    const text = this.scene.add
      .text(x, y, value, {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: size,
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setDepth(34);
    this.content.push(text);
  }
}
