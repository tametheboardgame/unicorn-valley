import type Phaser from 'phaser';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import type { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { shouldUsePortraitTouchControls } from '../input/TouchMovementPad';
import type { InteractionActionKind, InteractionTarget } from '../interaction/InteractionTarget';
import { getInteractionTargetPosition } from '../interaction/InteractionTargeting';
import { CONCEPT_UI, createFixedGraphics, drawConceptIcon, type ConceptIcon } from './ConceptUi';
import {
  drawNotificationSurface,
  notificationCssColour,
  NOTIFICATION_PALETTES,
} from './NotificationTheme';
import { UI_FONT } from './uiTheme';

interface PrimaryActionPresentation {
  label: string;
  icon: ConceptIcon;
}

const ACTION_PRESENTATION: Record<InteractionActionKind, PrimaryActionPresentation> = {
  talk: { label: 'Talk', icon: 'talk' },
  enter: { label: 'Enter', icon: 'enter' },
  start: { label: 'Start', icon: 'start' },
  inspect: { label: 'Inspect', icon: 'inspect' },
  buy: { label: 'Buy', icon: 'buy' },
  use: { label: 'Use', icon: 'use' },
  'pick-up': { label: 'Pick up', icon: 'interact' },
  decorate: { label: 'Decorate here', icon: 'interact' },
  interact: { label: 'Interact', icon: 'interact' },
};

function isAutomaticInteraction(target: InteractionTarget): boolean {
  return target.activationMode === 'automatic';
}

function getPrimaryActionPresentation(target: InteractionTarget): PrimaryActionPresentation {
  const presentation = ACTION_PRESENTATION[target.actionKind ?? 'interact'];
  return { ...presentation, label: target.actionLabel || presentation.label };
}

function formatInteractionLabel(target: InteractionTarget): string {
  const action = getPrimaryActionPresentation(target).label;
  return target.actionKind === 'talk'
    ? `${action} to ${target.label}`
    : `${action}: ${target.label}`;
}

function shouldRenderPortraitDomPrompt(): boolean {
  if (typeof globalThis.document === 'undefined') {
    return false;
  }
  return shouldUsePortraitTouchControls(
    globalThis.innerWidth,
    globalThis.innerHeight,
    globalThis.navigator?.maxTouchPoints ?? 0,
    'ontouchstart' in globalThis,
  );
}

function shouldShowContextHint(target: InteractionTarget | null): boolean {
  return target !== null && target.id !== 'interaction:cottage-sleep';
}

/** One semantic contextual action presentation for every exploration layout. */
export class InteractionPrompt {
  private readonly accessibility = getBrowserAccessibilitySettingsStore();
  private readonly panelShadow: Phaser.GameObjects.Arc;
  private readonly panel: Phaser.GameObjects.Arc;
  private readonly label: Phaser.GameObjects.Text;
  private readonly actionHalo: Phaser.GameObjects.Arc;
  private readonly actionIcon: Phaser.GameObjects.Graphics;
  private readonly hintPanel: Phaser.GameObjects.Rectangle;
  private readonly hintSurface: Phaser.GameObjects.Graphics;
  private readonly hintIcon: Phaser.GameObjects.Graphics;
  private readonly hintText: Phaser.GameObjects.Text;
  private readonly directTargetZone: Phaser.GameObjects.Zone;
  private readonly unsubscribeAccessibility: () => void;
  private domRoot: HTMLElement | null = null;
  private domButton: HTMLButtonElement | null = null;
  private domHint: HTMLElement | null = null;
  private currentTarget: InteractionTarget | null = null;
  private directTargetId: string | null = null;
  private renderedActionIcon: ConceptIcon | null = null;
  private renderedHighVisibility: boolean | null = null;

  public constructor(
    private readonly scene: Phaser.Scene,
    private readonly pointerInput: PointerTouchInputAdapter,
    private readonly onDirectTarget?: (targetId: string) => void,
  ) {
    const promptX = 1040;
    const promptY = 578;
    this.panelShadow = scene.add
      .circle(promptX + 7, promptY + 9, 88, CONCEPT_UI.shadow, 0.25)
      .setScrollFactor(0)
      .setDepth(118);
    this.actionHalo = scene.add
      .circle(promptX, promptY, 88, CONCEPT_UI.creamHighlight, 0.92)
      .setStrokeStyle(4, CONCEPT_UI.purpleStrong, 0.74)
      .setScrollFactor(0)
      .setDepth(119);
    this.panel = scene.add
      .circle(promptX, promptY, 82, CONCEPT_UI.purple, 1)
      .setName('exploration-interaction-prompt')
      .setStrokeStyle(6, CONCEPT_UI.purpleStrong, 1)
      .setScrollFactor(0)
      .setDepth(120);
    this.actionIcon = createFixedGraphics(scene, 'exploration-interaction-icon', 122);
    this.label = scene.add
      .text(promptX, promptY + 31, '', {
        color: '#fffaf1',
        fontFamily: UI_FONT,
        fontSize: '22px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 136 },
      })
      .setName('exploration-interaction-prompt-label')
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(123);

    const hintX = GAME_WIDTH / 2;
    const hintY = GAME_HEIGHT - 35;
    const hintWidth = 420;
    const hintHeight = 50;
    this.hintSurface = createFixedGraphics(scene, 'exploration-tablet-hint-surface', 118);
    drawNotificationSurface(this.hintSurface, 'context', hintX, hintY, hintWidth, hintHeight);
    this.hintPanel = scene.add
      .rectangle(hintX, hintY, hintWidth, hintHeight, CONCEPT_UI.white, 0.001)
      .setName('exploration-tablet-hint-panel')
      .setScrollFactor(0)
      .setDepth(119);
    this.hintIcon = createFixedGraphics(scene, 'exploration-tablet-hint-icon', 121);
    drawConceptIcon(
      this.hintIcon,
      'hint',
      hintX - hintWidth / 2 + 31,
      hintY,
      0.72,
      NOTIFICATION_PALETTES.context.accent,
    );
    this.hintText = scene.add
      .text(hintX + 10, hintY, '', {
        color: NOTIFICATION_PALETTES.context.text,
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 340 },
      })
      .setName('exploration-tablet-hint')
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(121);
    this.directTargetZone = scene.add
      .zone(0, 0, 126, 126)
      .setName('exploration-direct-interaction-target')
      .setData('interaction-direct-zone', true)
      .setDepth(116);
    this.bindDirectTargetZone();

    this.panel.on('pointerdown', this.pressCurrentTarget);
    this.panel.on('pointerup', this.releaseInteraction);
    this.panel.on('pointerout', this.releaseInteraction);
    this.panel.on('pointerupoutside', this.releaseInteraction);

    if (typeof globalThis.document !== 'undefined') {
      this.createResponsiveDomPrompt();
    }

    scene.events.on('pause', this.releaseInteraction, this);
    globalThis.addEventListener?.('blur', this.releaseInteraction);
    globalThis.addEventListener?.('resize', this.handleViewportChange);
    globalThis.addEventListener?.('orientationchange', this.handleViewportChange);
    globalThis.document?.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.unsubscribeAccessibility = this.accessibility.subscribe(() => this.refreshPresentation());
    this.setTarget(null);
  }

  public setTarget(target: InteractionTarget | null): void {
    this.currentTarget = target;
    const visible = target !== null && !isAutomaticInteraction(target);
    if (target && visible) {
      const fullActionLabel = formatInteractionLabel(target);
      const primaryAction = getPrimaryActionPresentation(target);
      if (this.label.text !== primaryAction.label) {
        this.label.setText(primaryAction.label);
      }
      if (this.renderedActionIcon !== primaryAction.icon) {
        drawConceptIcon(this.actionIcon, primaryAction.icon, 1040, 548, 1.05, CONCEPT_UI.white);
        this.renderedActionIcon = primaryAction.icon;
      }
      if (this.hintText.text !== target.label) {
        this.hintText.setText(target.label);
      }
      this.domButton?.setAttribute('aria-label', fullActionLabel);
      if (this.domButton && this.domButton.textContent !== fullActionLabel) {
        this.domButton.textContent = fullActionLabel;
      }
      if (this.domHint && this.domHint.textContent !== target.label) {
        this.domHint.textContent = target.label;
      }
      this.syncDirectTargetZone(target);
    } else {
      this.directTargetId = null;
      if (this.hintText.text !== '') {
        this.hintText.setText('');
      }
      if (this.domHint && this.domHint.textContent !== '') {
        this.domHint.textContent = '';
      }
    }
    this.refreshPresentation();
  }

  public destroy(): void {
    this.unsubscribeAccessibility();
    this.scene.events.off('pause', this.releaseInteraction, this);
    globalThis.removeEventListener?.('blur', this.releaseInteraction);
    globalThis.removeEventListener?.('resize', this.handleViewportChange);
    globalThis.removeEventListener?.('orientationchange', this.handleViewportChange);
    globalThis.document?.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.releaseInteraction();
    this.domRoot?.remove();
    this.domRoot = null;
    this.domButton = null;
    this.domHint = null;
    this.directTargetZone.destroy();
    this.actionHalo.destroy();
    this.actionIcon.destroy();
    this.hintPanel.destroy();
    this.hintSurface.destroy();
    this.hintIcon.destroy();
    this.hintText.destroy();
    this.panelShadow.destroy();
    this.panel.destroy();
    this.label.destroy();
  }

  private readonly pressCurrentTarget = (): void => {
    const target = this.currentTarget;
    if (target?.id === 'interaction:cottage-sleep' && target.result.type === 'callback') {
      target.result.activate();
      return;
    }
    if (target) {
      this.onDirectTarget?.(target.id);
    }
    this.pointerInput.setButton('INTERACT', true);
  };

  private readonly releaseInteraction = (): void => {
    this.pointerInput.setButton('INTERACT', false);
  };

  private readonly handleViewportChange = (): void => {
    this.releaseInteraction();
    this.refreshPresentation();
  };

  private readonly handleVisibilityChange = (): void => {
    if (globalThis.document?.hidden) {
      this.releaseInteraction();
    }
  };

  private bindDirectTargetZone(): void {
    this.directTargetZone.on('pointerdown', this.pressCurrentTarget);
    this.directTargetZone.on('pointerup', this.releaseInteraction);
    this.directTargetZone.on('pointerout', this.releaseInteraction);
    this.directTargetZone.on('pointerupoutside', this.releaseInteraction);
    this.directTargetZone.disableInteractive();
  }

  private syncDirectTargetZone(target: InteractionTarget): void {
    const position = getInteractionTargetPosition(target);
    const area = target.directArea;
    const zoneName = area?.name ?? 'exploration-direct-interaction-target';
    const zoneWidth = area?.width ?? 126;
    const zoneHeight = area?.height ?? 126;

    if (this.directTargetId !== target.id) {
      this.directTargetZone.disableInteractive();
      this.directTargetZone.setName(zoneName).setSize(zoneWidth, zoneHeight);
      this.directTargetId = target.id;
    }

    this.directTargetZone.setPosition(
      Math.round(position.x + (area?.offsetX ?? 0)),
      Math.round(position.y + (area?.offsetY ?? 0)),
    );
  }

  private createResponsiveDomPrompt(): void {
    const root = globalThis.document.createElement('div');
    root.className = 'mobile-interaction-prompt';
    const palette = NOTIFICATION_PALETTES.context;
    root.style.setProperty('--interaction-surface', notificationCssColour(palette.fill));
    root.style.setProperty('--interaction-border', notificationCssColour(palette.border));
    root.style.setProperty('--interaction-text', palette.text);
    root.dataset.mobileInteractionPrompt = 'true';
    root.hidden = true;

    const hint = globalThis.document.createElement('p');
    hint.className = 'mobile-interaction-hint';
    hint.textContent = '';

    const button = globalThis.document.createElement('button');
    button.type = 'button';
    button.className = 'mobile-interaction-button';
    button.textContent = 'Interact';

    const press = (event: PointerEvent): void => {
      event.preventDefault();
      button.classList.add('is-active');
      this.pressCurrentTarget();
    };
    const release = (event: PointerEvent): void => {
      event.preventDefault();
      button.classList.remove('is-active');
      this.releaseInteraction();
    };
    button.addEventListener('pointerdown', press);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', release);

    root.append(hint, button);
    (globalThis.document.querySelector('#game-shell') ?? globalThis.document.body).append(root);
    this.domRoot = root;
    this.domButton = button;
    this.domHint = hint;
  }

  private refreshPresentation(): void {
    const portrait = shouldRenderPortraitDomPrompt();
    const targetVisible =
      this.currentTarget !== null && !isAutomaticInteraction(this.currentTarget);
    const showContextHint = shouldShowContextHint(this.currentTarget);
    const canvasActionVisible = targetVisible && !portrait;
    const canvasHintVisible = targetVisible && !portrait && showContextHint;
    const highVisibility = this.accessibility.load().highVisibilityInteractions;

    this.panelShadow.setVisible(canvasActionVisible);
    this.actionHalo.setVisible(canvasActionVisible);
    this.panel.setVisible(canvasActionVisible);
    this.label.setVisible(canvasActionVisible);
    this.actionIcon.setVisible(canvasActionVisible);
    this.hintPanel.setVisible(canvasHintVisible);
    this.hintSurface.setVisible(canvasHintVisible);
    this.hintIcon.setVisible(canvasHintVisible);
    this.hintText.setVisible(canvasHintVisible);

    if (canvasActionVisible) {
      if (this.panel.input?.enabled !== true) {
        this.panel.setInteractive({ useHandCursor: true });
      }
    } else {
      this.panel.disableInteractive();
      this.releaseInteraction();
    }

    if (this.currentTarget && targetVisible) {
      this.syncDirectTargetZone(this.currentTarget);
      if (this.directTargetZone.input?.enabled !== true) {
        this.directTargetZone.setInteractive({ useHandCursor: true });
      }
    } else {
      this.directTargetZone.disableInteractive();
    }

    if (this.domRoot) {
      this.domRoot.hidden = !(targetVisible && portrait);
      this.domRoot.classList.toggle('is-high-visibility', highVisibility);
    }
    if (this.domHint) {
      this.domHint.hidden = !showContextHint;
    }

    if (this.renderedHighVisibility !== highVisibility) {
      this.panel.setFillStyle(highVisibility ? 0xffef9f : CONCEPT_UI.purple, 1);
      this.panel.setStrokeStyle(
        highVisibility ? 8 : 6,
        highVisibility ? 0x513161 : CONCEPT_UI.purpleStrong,
        1,
      );
      this.label.setColor(highVisibility ? '#321d3b' : '#fffaf1');
      this.label.setFontSize(highVisibility ? 24 : 22);
      this.renderedHighVisibility = highVisibility;
    }

    if (this.currentTarget && targetVisible) {
      const primaryAction = getPrimaryActionPresentation(this.currentTarget);
      if (this.label.text !== primaryAction.label) {
        this.label.setText(primaryAction.label);
      }
      const actionLabel = formatInteractionLabel(this.currentTarget);
      const domLabel = `${highVisibility ? '★ ' : ''}${actionLabel}${highVisibility ? ' ★' : ''}`;
      if (this.domButton && this.domButton.textContent !== domLabel) {
        this.domButton.textContent = domLabel;
      }
    }
  }
}
