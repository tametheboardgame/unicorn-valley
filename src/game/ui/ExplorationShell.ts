import { shimmerIcon as currencyIcon } from '../visual/ShimmerArt';
import { formatShimmers } from '../economy/formatShimmers';
import Phaser from 'phaser';
import { ShimmerEconomyService } from '../economy/ShimmerEconomyService';
import { getExplorationSnackBoostRemainingSeconds } from '../input/ExplorationGallop';
import type { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { TouchMovementPad } from '../input/TouchMovementPad';
import { openExplorationModal } from '../interaction/InteractionModalState';
import { getBrowserSaveService } from '../save/browserSaveService';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { CONCEPT_UI, createFixedGraphics, drawConceptIcon, type ConceptIcon } from './ConceptUi';
import {
  drawExplorationHudNavigation,
  EXPLORATION_HUD_BUTTONS,
  EXPLORATION_HUD_SHIMMER,
} from './ExplorationHudStyle';
import { drawEnamel, ENAMEL_INK } from './UiEnamel';
import { ExplorationChrome } from './ExplorationChrome';
import { shellManagesSceneAudio, supportsExplorationShell } from './ExplorationShellConfig';
import { RewardFeedback } from './RewardFeedback';
import { UI_FONT } from './uiTheme';

interface ShellButton {
  shadow: Phaser.GameObjects.Rectangle;
  button: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  decorations: Phaser.GameObjects.GameObject[];
}

const shellsByScene = new WeakMap<Phaser.Scene, ExplorationShell>();

type ExplorationMenuSceneKey = 'InventoryScene' | 'WonderbookScene';

let inventorySceneRegistration: Promise<void> | null = null;
let wonderbookSceneRegistration: Promise<void> | null = null;

function ensureExplorationMenuSceneRegistered(
  game: Phaser.Game,
  sceneKey: ExplorationMenuSceneKey,
): Promise<void> {
  if (game.scene.keys[sceneKey]) {
    return Promise.resolve();
  }

  if (sceneKey === 'InventoryScene') {
    inventorySceneRegistration ??= import('../scenes/InventoryScene').then(({ InventoryScene }) => {
      if (!game.scene.keys.InventoryScene) {
        game.scene.add('InventoryScene', InventoryScene, false);
      }
    });
    return inventorySceneRegistration;
  }

  wonderbookSceneRegistration ??= import('../scenes/WonderbookScene').then(
    ({ WonderbookScene }) => {
      if (!game.scene.keys.WonderbookScene) {
        game.scene.add('WonderbookScene', WonderbookScene, false);
      }
    },
  );
  return wonderbookSceneRegistration;
}

/**
 * Canonical exploration shell.
 *
 * The old pre-concept Bag / Book / Sound / Controls layout has been removed rather than retained
 * as a responsive fallback. Landscape desktop, tablet and phone therefore share this one canvas
 * presentation. Portrait phone replaces it with the dedicated DOM dock via
 * PortraitConceptPresentationManager, but the underlying canvas shell remains this same concept
 * presentation so rotating the device can never restore the retired layout.
 */
export class ExplorationShell {
  private readonly bagShadow: Phaser.GameObjects.Rectangle;
  private readonly bagButton: Phaser.GameObjects.Rectangle;
  private readonly bagLabel: Phaser.GameObjects.Text;
  private readonly bookShadow: Phaser.GameObjects.Rectangle;
  private readonly bookButton: Phaser.GameObjects.Rectangle;
  private readonly bookLabel: Phaser.GameObjects.Text;
  private readonly mapButtonSet: ShellButton;
  private readonly settingsButtonSet: ShellButton;
  private readonly shimmerPanel: Phaser.GameObjects.Rectangle;
  private readonly shimmerLabel: Phaser.GameObjects.Text;
  private readonly economy = new ShimmerEconomyService(getBrowserSaveService());
  private readonly audioSettingsPanel: AudioSettingsPanel;
  private readonly touchMovementPad: TouchMovementPad;
  private readonly explorationChrome: ExplorationChrome;
  private readonly rewardFeedback: RewardFeedback;
  private readonly refreshTimer: Phaser.Time.TimerEvent;
  private readonly decorations: Phaser.GameObjects.GameObject[] = [];
  private destroyed = false;
  private openingNavigationModal = false;

  public static ensure(
    scene: Phaser.Scene,
    pointerInput: PointerTouchInputAdapter,
  ): ExplorationShell {
    const existing = shellsByScene.get(scene);
    if (existing) {
      return existing;
    }

    const shell = new ExplorationShell(scene, pointerInput);
    shellsByScene.set(scene, shell);
    return shell;
  }

  private constructor(
    private readonly scene: Phaser.Scene,
    pointerInput: PointerTouchInputAdapter,
  ) {
    if (!supportsExplorationShell(scene.scene.key)) {
      throw new Error(`Exploration shell is not supported in ${scene.scene.key}.`);
    }

    // Exploration cameras use smooth follow, which naturally produces fractional scroll values.
    // Round only the rendered camera pixels so fixed HUD text stays visually locked to the screen.
    scene.cameras.main.roundPixels = true;

    this.createConceptNavigationGroup();

    const [map, bag, book, settings] = EXPLORATION_HUD_BUTTONS.map(
      ({ x, width, label, name, size, icon }) =>
        this.createShellButton(x, 52, width, 72, label, name, size, icon),
    );
    this.bagShadow = bag.shadow;
    this.bagButton = bag.button;
    this.bagLabel = bag.label;
    this.bookShadow = book.shadow;
    this.bookButton = book.button;
    this.bookLabel = book.label;
    this.mapButtonSet = map;
    this.settingsButtonSet = settings;
    this.decorations.push(
      ...map.decorations,
      ...bag.decorations,
      ...book.decorations,
      ...settings.decorations,
    );

    const {
      x: shimmerX,
      y: shimmerY,
      width: shimmerWidth,
      height: shimmerHeight,
    } = EXPLORATION_HUD_SHIMMER;
    const shimmerSurface = createFixedGraphics(scene, 'exploration-shell-shimmer-surface', 119);
    drawEnamel(shimmerSurface, shimmerX, shimmerY, shimmerWidth, shimmerHeight, 'plum', 28);
    const shimmerIcon = currencyIcon(scene, shimmerX - 76, shimmerY, 46)
      .setName('exploration-shell-shimmer-icon')
      .setScrollFactor(0)
      .setDepth(121);
    this.decorations.push(shimmerSurface, shimmerIcon);

    this.shimmerPanel = scene.add
      .rectangle(shimmerX, shimmerY, shimmerWidth, shimmerHeight, CONCEPT_UI.white, 0.001)
      .setName('exploration-shell-shimmer-panel')
      .setScrollFactor(0)
      .setDepth(120);
    this.shimmerLabel = scene.add
      .text(shimmerX + 18, shimmerY, '', {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '18px',
        fontStyle: 'bold',
      })
      .setName('exploration-shell-shimmer-label')
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(121);

    this.audioSettingsPanel = new AudioSettingsPanel(
      scene,
      shellManagesSceneAudio(scene.scene.key),
    );
    this.audioSettingsPanel.setLauncherVisible(false);

    this.touchMovementPad = TouchMovementPad.ensure(scene, pointerInput);
    this.explorationChrome = new ExplorationChrome(scene, this.touchMovementPad);
    this.rewardFeedback = new RewardFeedback(scene);

    this.bagButton.on('pointerdown', this.openBag, this);
    this.bookButton.on('pointerdown', this.openWonderbook, this);
    this.mapButtonSet.button.on('pointerdown', this.openMap, this);
    this.settingsButtonSet.button.on('pointerdown', this.openSettings, this);
    scene.input.keyboard?.on('keydown-I', this.openBag, this);
    scene.input.keyboard?.on('keydown-B', this.openWonderbook, this);
    this.refreshTimer = scene.time.addEvent({
      delay: 300,
      loop: true,
      callback: this.refresh,
      callbackScope: this,
    });
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);

    this.refresh();
  }

  public refresh(): void {
    if (this.destroyed) {
      return;
    }
    this.touchMovementPad.refresh();
    this.explorationChrome.refresh();
    const snackSeconds = getExplorationSnackBoostRemainingSeconds();
    const shimmerText =
      snackSeconds > 0
        ? `${formatShimmers(this.economy.getBalance())}  •  Boost ${snackSeconds}s`
        : `${formatShimmers(this.economy.getBalance())}`;

    // Phaser rebuilds a Text object's canvas texture on setText. Avoid doing that every 300 ms
    // when the value has not changed, as repeated re-rasterisation can look like a tiny HUD wobble.
    if (this.shimmerLabel.text !== shimmerText) {
      this.shimmerLabel.setText(shimmerText);
      this.shimmerLabel.setScale(
        Math.min(1, (EXPLORATION_HUD_SHIMMER.width - 68) / this.shimmerLabel.width),
      );
    }
  }

  public destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    this.refreshTimer.destroy();
    this.scene.input.keyboard?.off('keydown-I', this.openBag, this);
    this.scene.input.keyboard?.off('keydown-B', this.openWonderbook, this);
    this.bagButton.off('pointerdown', this.openBag, this);
    this.bookButton.off('pointerdown', this.openWonderbook, this);
    this.mapButtonSet.button.off('pointerdown', this.openMap, this);
    this.settingsButtonSet.button.off('pointerdown', this.openSettings, this);
    this.bagShadow.destroy();
    this.bagButton.destroy();
    this.bagLabel.destroy();
    this.bookShadow.destroy();
    this.bookButton.destroy();
    this.bookLabel.destroy();
    this.destroyShellButton(this.mapButtonSet);
    this.destroyShellButton(this.settingsButtonSet);
    this.shimmerPanel.destroy();
    this.shimmerLabel.destroy();
    for (const decoration of this.decorations) {
      decoration.destroy();
    }
    this.decorations.length = 0;
    this.audioSettingsPanel.destroy();
    this.explorationChrome.destroy();
    this.rewardFeedback.destroy();
    this.touchMovementPad.destroy();
    if (shellsByScene.get(this.scene) === this) {
      shellsByScene.delete(this.scene);
    }
  }

  private createConceptNavigationGroup(): void {
    const surface = createFixedGraphics(this.scene, 'exploration-shell-nav-group', 118);
    drawExplorationHudNavigation(surface);
    this.decorations.push(surface);
  }

  private createShellButton(
    x: number,
    y: number,
    width: number,
    height: number,
    text: string,
    name: string,
    fontSize: number,
    icon: ConceptIcon,
  ): ShellButton {
    const shadow = this.scene.add
      .rectangle(x, y, width, height, CONCEPT_UI.shadow, 0)
      .setScrollFactor(0)
      .setDepth(119);
    const hover = this.scene.add
      .rectangle(x, y, width - 8, height - 10, CONCEPT_UI.purpleLight, 0)
      .setName(`exploration-shell-${name}-hover`)
      .setScrollFactor(0)
      .setDepth(119);
    const button = this.scene.add
      .rectangle(x, y, width, height, CONCEPT_UI.white, 0.001)
      .setName(`exploration-shell-${name}-button`)
      .setScrollFactor(0)
      .setDepth(120)
      .setInteractive({ useHandCursor: true });
    const iconGraphic = createFixedGraphics(this.scene, `exploration-shell-${name}-icon`, 121);
    const iconScale = icon === 'settings' ? 0.76 : 0.9;
    drawConceptIcon(iconGraphic, icon, x, y - 14, iconScale, CONCEPT_UI.goldLight);
    const label = this.scene.add
      .text(x, y + 22, text, {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: `${fontSize}px`,
        fontStyle: 'bold',
      })
      .setName(`exploration-shell-${name}-label`)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(122);

    button.on('pointerover', () => {
      hover.setFillStyle(CONCEPT_UI.purpleLight, 0.17);
      label.setColor('#ffe4ba');
    });
    button.on('pointerout', () => {
      hover.setFillStyle(CONCEPT_UI.purpleLight, 0);
      label.setColor(ENAMEL_INK);
    });
    button.on('pointerdown', () => {
      hover.setFillStyle(CONCEPT_UI.goldLight, 0.28);
    });
    return { shadow, button, label, decorations: [hover, iconGraphic] };
  }

  private destroyShellButton(buttonSet: ShellButton): void {
    buttonSet.shadow.destroy();
    buttonSet.button.destroy();
    buttonSet.label.destroy();
  }

  private openBag(): void {
    void this.openRegisteredNavigationModal('InventoryScene', { initialTab: 'items' });
  }

  private openMap(): void {
    void this.openRegisteredNavigationModal('InventoryScene', { initialTab: 'map' });
  }

  private openWonderbook(): void {
    void this.openRegisteredNavigationModal('WonderbookScene');
  }

  private async openRegisteredNavigationModal(
    sceneKey: ExplorationMenuSceneKey,
    data: Record<string, unknown> = {},
  ): Promise<void> {
    if (this.destroyed || this.openingNavigationModal) {
      return;
    }

    this.openingNavigationModal = true;
    try {
      await ensureExplorationMenuSceneRegistered(this.scene.sys.game, sceneKey);
      if (this.destroyed || !this.scene.scene.isActive()) {
        return;
      }
      openExplorationModal(this.scene, sceneKey, data);
    } finally {
      this.openingNavigationModal = false;
    }
  }

  private openSettings(): void {
    if (this.destroyed) {
      return;
    }
    void this.audioSettingsPanel.openSettings();
  }
}
