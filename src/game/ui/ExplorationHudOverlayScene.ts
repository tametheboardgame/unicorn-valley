import { shimmerIcon } from '../visual/ShimmerArt';
import Phaser from 'phaser';
import {
  EXPLORATION_MODAL_SCENE_KEYS,
  isInteractionActivationSuppressed,
  isInteractionModalActive,
} from '../interaction/InteractionModalState';
import { CONCEPT_UI, type ConceptIcon, createFixedGraphics, drawConceptIcon } from './ConceptUi';
import {
  drawExplorationHudNavigation,
  EXPLORATION_HUD_BUTTONS,
  EXPLORATION_HUD_LOCATION,
  EXPLORATION_HUD_SHIMMER,
} from './ExplorationHudStyle';
import { resolveArcadeTicketBalance, supportsExplorationShell } from './ExplorationShellConfig';
import { drawEnamel, ENAMEL_INK } from './UiEnamel';
import { UI_FONT } from './uiTheme';

const SCENE_KEY = 'ExplorationHudOverlayScene';
const SYNC_MS = 90;

const SOURCE_TOP_HUD_NAMES = new Set([
  'exploration-shell-nav-shadow',
  'exploration-shell-nav-group',
  'exploration-shell-map-hover',
  'exploration-shell-map-button',
  'exploration-shell-map-icon',
  'exploration-shell-map-label',
  'exploration-shell-bag-hover',
  'exploration-shell-bag-button',
  'exploration-shell-bag-icon',
  'exploration-shell-bag-label',
  'exploration-shell-book-hover',
  'exploration-shell-book-button',
  'exploration-shell-book-icon',
  'exploration-shell-book-label',
  'exploration-shell-settings-nav-hover',
  'exploration-shell-settings-nav-button',
  'exploration-shell-settings-nav-icon',
  'exploration-shell-settings-nav-label',
  'exploration-shell-shimmer-shadow',
  'exploration-shell-shimmer-surface',
  'exploration-shell-shimmer-panel',
  'exploration-shell-shimmer-icon',
  'exploration-shell-shimmer-label',
  'exploration-location-title-shadow',
  'exploration-location-title-surface',
  'exploration-location-title-panel',
  'exploration-location-icon',
  'exploration-location-title',
]);

interface OverlayButton {
  button: Phaser.GameObjects.Rectangle;
  hover: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
}

function usesPortraitDock(): boolean {
  if (typeof globalThis.document === 'undefined') {
    return false;
  }
  const coarsePointer =
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(pointer: coarse), (any-pointer: coarse)').matches;
  const touchCapable =
    (globalThis.navigator?.maxTouchPoints ?? 0) > 0 ||
    'ontouchstart' in globalThis ||
    coarsePointer;
  return (
    touchCapable && globalThis.innerWidth <= 700 && globalThis.innerHeight > globalThis.innerWidth
  );
}

function textObject(scene: Phaser.Scene, name: string): Phaser.GameObjects.Text | null {
  const object = scene.children.getByName(name);
  return object instanceof Phaser.GameObjects.Text ? object : null;
}

/**
 * Fixed exploration HUD rendered in its own scene.
 *
 * Phaser recommends separating HUD/UI from a smoothly-following world camera when fixed text shows
 * sub-pixel jitter. The authoritative world-shell buttons and text remain in the exploration scene
 * for behaviour/state, but their top-chrome presentation is hidden and mirrored here. Movement,
 * interaction prompts and gameplay stay in the world scene.
 */
export class ExplorationHudOverlayScene extends Phaser.Scene {
  private readonly hudObjects: Phaser.GameObjects.GameObject[] = [];
  private locationLabel: Phaser.GameObjects.Text | null = null;
  private shimmerLabel: Phaser.GameObjects.Text | null = null;
  private ticketSurface: Phaser.GameObjects.Graphics | null = null;
  private ticketLabel: Phaser.GameObjects.Text | null = null;
  private syncTimer: Phaser.Time.TimerEvent | null = null;
  private currentWorld: Phaser.Scene | null = null;
  private suppressedSourceWorld: Phaser.Scene | null = null;
  private suppressedSourceLocation: Phaser.GameObjects.Text | null = null;
  private suppressedSourceShimmer: Phaser.GameObjects.Text | null = null;
  private hudVisible = true;
  private coinCreated = false;

  public constructor() {
    super(SCENE_KEY);
  }

  public create(): void {
    this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
    this.cameras.main.roundPixels = true;
    this.createNavigation();
    this.createShimmer();
    this.createArcadeTickets();
    this.createLocation();
    this.setHudVisible(false);
    this.syncTimer = this.time.addEvent({
      delay: SYNC_MS,
      loop: true,
      callback: this.sync,
      callbackScope: this,
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.syncTimer?.destroy();
      this.syncTimer = null;
      this.coinCreated = false;
      this.hudObjects.length = 0;
      this.hudVisible = true;
    });
    this.sync();
  }

  private createNavigation(): void {
    const navSurface = createFixedGraphics(this, 'exploration-hud-overlay-nav-surface', 11);
    drawExplorationHudNavigation(navSurface);
    this.hudObjects.push(navSurface);

    for (const { x, width, label, name, size, icon } of EXPLORATION_HUD_BUTTONS) {
      this.createButton(
        x,
        52,
        width,
        72,
        label,
        name,
        size,
        icon,
        `exploration-shell-${name}-button`,
      );
    }
  }

  private createButton(
    x: number,
    y: number,
    width: number,
    height: number,
    text: string,
    name: string,
    fontSize: number,
    icon: ConceptIcon,
    sourceButtonName: string,
  ): OverlayButton {
    const hover = this.add
      .rectangle(x, y, width - 8, height - 10, CONCEPT_UI.purpleLight, 0)
      .setName(`exploration-hud-overlay-${name}-hover`)
      .setDepth(12);
    const button = this.add
      .rectangle(x, y, width, height, CONCEPT_UI.white, 0.001)
      .setName(`exploration-hud-overlay-${name}-button`)
      .setDepth(13)
      .setInteractive({ useHandCursor: true });
    const iconGraphic = createFixedGraphics(this, `exploration-hud-overlay-${name}-icon`, 14);
    drawConceptIcon(
      iconGraphic,
      icon,
      x,
      y - 14,
      icon === 'settings' ? 0.76 : 0.9,
      CONCEPT_UI.goldLight,
    );
    const label = this.add
      .text(x, y + 22, text, {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: `${fontSize}px`,
        fontStyle: 'bold',
      })
      .setName(`exploration-hud-overlay-${name}-label`)
      .setOrigin(0.5)
      .setDepth(15);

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
    button.on('pointerup', () => {
      hover.setFillStyle(CONCEPT_UI.purpleLight, 0.17);
      this.activateSourceButton(sourceButtonName);
    });

    this.hudObjects.push(hover, button, iconGraphic, label);
    return { button, hover, label };
  }

  private createShimmer(): void {
    const { x, y, width, height } = EXPLORATION_HUD_SHIMMER;
    const surface = createFixedGraphics(this, 'exploration-hud-overlay-shimmer-surface', 11);
    drawEnamel(surface, x, y, width, height, 'plum', 28);
    const panel = this.add
      .rectangle(x, y, width, height, CONCEPT_UI.white, 0.001)
      .setName('exploration-hud-overlay-shimmer-panel')
      .setDepth(13);
    this.shimmerLabel = this.add
      .text(x + 18, y, '', {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '18px',
        fontStyle: 'bold',
      })
      .setName('exploration-hud-overlay-shimmer-label')
      .setOrigin(0.5)
      .setDepth(15);
    this.hudObjects.push(surface, panel, this.shimmerLabel);
  }

  private createLocation(): void {
    const { x, y, width, height } = EXPLORATION_HUD_LOCATION;
    const surface = createFixedGraphics(this, 'exploration-hud-overlay-location-surface', 11);
    drawEnamel(surface, x, y, width, height, 'plum', 28);
    const panel = this.add
      .rectangle(x, y, width, height, CONCEPT_UI.white, 0.001)
      .setName('exploration-hud-overlay-location-panel')
      .setDepth(13);
    const icon = createFixedGraphics(this, 'exploration-hud-overlay-location-icon', 14);
    drawConceptIcon(icon, 'location', x - 126, y, 0.82, CONCEPT_UI.purpleLight);
    this.locationLabel = this.add
      .text(x + 22, y, '', {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '19px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 234 },
      })
      .setName('exploration-hud-overlay-location-label')
      .setOrigin(0.5)
      .setDepth(15);
    this.hudObjects.push(surface, panel, icon, this.locationLabel);
  }

  private createArcadeTickets(): void {
    const { x, y, width, height } = EXPLORATION_HUD_SHIMMER;
    const ticketsY = y + height;
    this.ticketSurface = createFixedGraphics(this, 'exploration-hud-overlay-tickets-surface', 11);
    drawEnamel(this.ticketSurface, x, ticketsY, width, 42, 'plum', 20);
    this.ticketLabel = this.add
      .text(x, ticketsY, '', {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '17px',
        fontStyle: 'bold',
      })
      .setName('exploration-hud-overlay-tickets-label')
      .setOrigin(0.5)
      .setDepth(15);
  }

  private syncArcadeTickets(balance: string | null): void {
    this.ticketSurface?.setVisible(balance !== null);
    this.ticketLabel?.setVisible(balance !== null);
    if (balance !== null && this.ticketLabel?.text !== balance) this.ticketLabel?.setText(balance);
  }

  private sync(): void {
    if (usesPortraitDock() || this.modalSceneIsOpen()) {
      this.currentWorld = null;
      this.setHudVisible(false);
      return;
    }

    const world = this.findActiveWorldScene();
    if (!world || isInteractionModalActive(world)) {
      this.currentWorld = null;
      this.setHudVisible(false);
      return;
    }

    const sourceLocation = textObject(world, 'exploration-location-title');
    const sourceShimmer = textObject(world, 'exploration-shell-shimmer-label');
    if (!sourceLocation || !sourceShimmer) {
      this.setHudVisible(false);
      return;
    }

    if (
      this.suppressedSourceWorld !== world ||
      this.suppressedSourceLocation !== sourceLocation ||
      this.suppressedSourceShimmer !== sourceShimmer
    ) {
      this.suppressSourceTopHud(world);
      this.suppressedSourceWorld = world;
      this.suppressedSourceLocation = sourceLocation;
      this.suppressedSourceShimmer = sourceShimmer;
    }

    // The overlay starts before PreloadScene. Wait for the first world HUD to load its art.
    if (!this.coinCreated) {
      const icon = shimmerIcon(this, EXPLORATION_HUD_SHIMMER.x - 76, EXPLORATION_HUD_SHIMMER.y, 46)
        .setName('exploration-hud-overlay-shimmer-icon')
        .setScrollFactor(0)
        .setDepth(14);
      this.hudObjects.push(icon);
      this.coinCreated = true;
    }
    this.currentWorld = world;
    if (this.locationLabel?.text !== sourceLocation.text) {
      this.locationLabel?.setText(sourceLocation.text);
    }
    if (this.shimmerLabel?.text !== sourceShimmer.text) {
      this.shimmerLabel?.setText(sourceShimmer.text).setScale(sourceShimmer.scaleX);
    }
    this.setHudVisible(true);
    this.syncArcadeTickets(resolveArcadeTicketBalance(world));
  }

  private findActiveWorldScene(): Phaser.Scene | null {
    for (const scene of Object.values(this.game.scene.keys)) {
      if (supportsExplorationShell(scene.scene.key) && scene.scene.isActive()) {
        return scene;
      }
    }
    return null;
  }

  private modalSceneIsOpen(): boolean {
    for (const sceneKey of EXPLORATION_MODAL_SCENE_KEYS) {
      if (this.game.scene.isActive(sceneKey)) {
        return true;
      }
    }
    return false;
  }

  private suppressSourceTopHud(world: Phaser.Scene): void {
    for (const object of world.children.list) {
      if (!SOURCE_TOP_HUD_NAMES.has(object.name)) {
        continue;
      }
      const suppressible = object as Phaser.GameObjects.GameObject & {
        setAlpha?: (alpha: number) => unknown;
      };
      suppressible.setAlpha?.(0.001);
    }
  }

  private setHudVisible(visible: boolean): void {
    if (!visible) this.syncArcadeTickets(null);
    if (this.hudVisible === visible) {
      return;
    }
    this.hudVisible = visible;
    for (const object of this.hudObjects) {
      const visibleObject = object as Phaser.GameObjects.GameObject & {
        setVisible: (nextVisible: boolean) => unknown;
      };
      visibleObject.setVisible(visible);
    }
  }

  private activateSourceButton(sourceButtonName: string): void {
    const world = this.currentWorld ?? this.findActiveWorldScene();
    if (
      !world ||
      !world.scene.isActive() ||
      isInteractionModalActive(world) ||
      isInteractionActivationSuppressed()
    ) {
      return;
    }
    const source = world.children.getByName(sourceButtonName);
    if (!(source instanceof Phaser.GameObjects.Rectangle)) {
      return;
    }
    // Keep the HUD visible until sync observes a real modal scene.
    // If a source action cannot open its modal, navigation must remain usable.
    source.emit('pointerdown');
  }
}

export function ensureExplorationHudOverlayScene(game: Phaser.Game): void {
  if (!game.scene.keys[SCENE_KEY]) {
    game.scene.add(SCENE_KEY, ExplorationHudOverlayScene, true);
    return;
  }
  if (!game.scene.isActive(SCENE_KEY)) {
    game.scene.start(SCENE_KEY);
  }
}
