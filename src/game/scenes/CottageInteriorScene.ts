import { cottagePicture, preloadCottage } from '../home/CottageArt';
import Phaser from 'phaser';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getBrowserAtmosphericTimeService } from '../atmosphere/AtmosphericTimeService';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import {
  COTTAGE_DECORATE_MODE_DATA_KEY,
  COTTAGE_DECORATE_TOGGLE_EVENT,
  COTTAGE_STYLE_OPEN_EVENT,
} from '../home/CottageDecorateModeState';
import { resolveCottageDecorationPlacementBehaviour } from '../home/CottageDecorationCatalogue';
import { renderCottageDecoration } from '../home/CottageDecorationPresentation';
import { CottageFriendVisitManager } from '../home/CottageFriendVisitManager';
import { renderCottagePermanentFurnishings } from '../home/CottageFurnitureRenderer';
import { buildCottageHomeView, type CottageHomeView } from '../home/CottageHomeView';
import { CottageSleepController } from '../home/CottageSleepController';
import { renderCottageFuturePortalBay } from '../home/CottageStoryArchitectureRenderer';
import { LUMA_COMPANION_HATCHED_FLAG } from '../home/CottageStoryFlags';
import { resolveCottageStyle } from '../home/CottageStyleCatalogue';
import { renderCottageRoomSurfaces } from '../home/CottageSurfaceRenderer';
import { createCottageValleyLights } from '../home/CottageValleyLights';
import { HomeDecorationService } from '../home/HomeDecorationService';
import { InputController } from '../input/InputController';
import { KeyboardInputAdapter } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { shouldShowTouchMovementPad, TouchMovementPad } from '../input/TouchMovementPad';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { PlayerEntity } from '../player/PlayerEntity';
import { followExplorationPlayer } from '../world/ExplorationCamera';
import { DEFAULT_PLAYER_SPEED, resolvePlayerMovement } from '../player/PlayerMovement';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { getBrowserSaveService } from '../save/browserSaveService';
import {
  MOONFLOWER_GLADE_LOCATION_ID,
  saveLocationCheckpoint,
} from '../save/saveLocationCheckpoint';
import type { HomeStyleState } from '../save/saveSchema';
import { createConfirmationButton, createConfirmationPanel } from '../ui/ConfirmationModalStyle';
import { UI_DESIGN_TOKENS } from '../ui/UiDesignSystem';
import { PAINTED_PIP_TEXTURE_KEY } from '../visual/PipSpriteAsset';
import { renderWonderbookWorldProp } from '../wonderbook/WonderbookWorldProp';
import {
  COTTAGE_INTERIOR_LOCATION_ID,
  COTTAGE_EXIT_RADIUS,
  COTTAGE_INTERIOR_MAP,
  type CottageDecorationSlot,
} from '../world/CottageInteriorMap';
import {
  COTTAGE_SEMANTIC_ANCHOR_IDS,
  resolveCottageSemanticAnchor,
} from '../world/CottageSemanticAnchors';
import type { MapPoint } from '../world/MapTraversal';
import { MOONFLOWER_GLADE_MAP, setMoonflowerGladePlayerSpawn } from '../world/MoonflowerGladeMap';
import { worldDepthForY } from '../world/WorldDepth';
import { bindSceneLifecycle, type SceneLifecycleScope } from './SceneLifecycleScope';

interface CottageInteriorSceneData {
  decorateMode?: boolean;
  playerPosition?: MapPoint;
}

const COLLISION_TEXTURE_KEY = 'cottage-collision-pixel';
const SAVED_PLAYER_TEXTURE_KEY = 'player-unicorn-cottage';
const COTTAGE_INTERACTION_OWNER = 'cottage-interior';
const DECORATION_INTERACTION_PREFIX = 'interaction:cottage-decoration:';
const DECORATE_MARKER_FILL = 0x8dd5ec;
const DECORATE_MARKER_STROKE = 0x4f9fc4;

export class CottageInteriorScene extends Phaser.Scene {
  private inputController: InputController | null = null;
  private pointerInput: PointerTouchInputAdapter | null = null;
  private touchMovementPad: TouchMovementPad | null = null;
  private player: PlayerEntity | null = null;
  private collisionGroup: Phaser.Physics.Arcade.StaticGroup | null = null;
  private lifecycle: SceneLifecycleScope | null = null;
  private decorationService: HomeDecorationService | null = null;
  private friendVisitManager: CottageFriendVisitManager | null = null;
  private sleepController: CottageSleepController | null = null;
  private homeStateObjects: Phaser.GameObjects.GameObject[] = [];
  private decorateModeObjects: Phaser.GameObjects.GameObject[] = [];
  private finishDecoratingObjects: Phaser.GameObjects.GameObject[] = [];
  private finishDecoratingPromptActive = false;
  private finishDecoratingDoorLatch = false;
  private normalInteractions: readonly InteractionTarget[] = [];
  private decorationInteractions: readonly InteractionTarget[] = [];
  private decorateModeActive = false;

  public constructor() {
    super('CottageInteriorScene');
  }

  public preload(): void {
    preloadCottage(this);
    preloadPaintedUnicornArt(this);
    if (!this.textures.exists(PAINTED_PIP_TEXTURE_KEY)) {
      this.load.image(PAINTED_PIP_TEXTURE_KEY, '/assets/unicorn/pip-painted.webp');
    }
  }

  public create(data: CottageInteriorSceneData = {}): void {
    this.decorateModeActive = data.decorateMode === true;
    // Scene start data is transient. Phaser retains scene settings between starts, so consume the
    // editor-return flag immediately or a later ordinary cottage entry can resurrect Decorate mode.
    this.sys.settings.data = {};
    this.data.set(COTTAGE_DECORATE_MODE_DATA_KEY, this.decorateModeActive);
    this.lifecycle?.close();
    this.lifecycle = bindSceneLifecycle(this.events);
    this.events.on(COTTAGE_DECORATE_TOGGLE_EVENT, this.toggleDecorateMode, this);
    this.lifecycle.own(() =>
      this.events.off(COTTAGE_DECORATE_TOGGLE_EVENT, this.toggleDecorateMode, this),
    );
    this.events.on(COTTAGE_STYLE_OPEN_EVENT, this.openStyleEditor, this);
    this.lifecycle.own(() => this.events.off(COTTAGE_STYLE_OPEN_EVENT, this.openStyleEditor, this));

    const saveService = getBrowserSaveService();
    const save = saveLocationCheckpoint(saveService, COTTAGE_INTERIOR_LOCATION_ID);
    const cottageStyle = resolveCottageStyle(save.home.style);

    const homeView = buildCottageHomeView(save);
    this.createEnvironment(cottageStyle, homeView);
    this.ensureCollisionTexture();
    this.decorationService = new HomeDecorationService(saveService);
    this.renderHomeState(homeView);
    this.renderPlacedDecorations(homeView);
    const valleyLights = createCottageValleyLights(this, saveService);
    this.normalInteractions = [
      ...this.createNormalInteractions(homeView),
      ...(valleyLights ? [valleyLights] : []),
    ];
    this.decorationInteractions = this.createDecorationInteractions(homeView);

    const appearance = parseUnicornAppearance(save.profile.appearance);
    createUnicornAppearanceTexture(this, SAVED_PLAYER_TEXTURE_KEY, appearance);

    const map = COTTAGE_INTERIOR_MAP;
    this.physics.world.setBounds(
      map.margin,
      map.margin,
      map.width - map.margin * 2,
      map.height - map.margin * 2,
    );

    this.collisionGroup = this.createCollisionMap();
    this.addDecorationColliders(homeView);
    const playerSpawn = data.playerPosition ?? map.playerSpawn;
    this.player = new PlayerEntity(
      this,
      playerSpawn.x,
      playerSpawn.y,
      SAVED_PLAYER_TEXTURE_KEY,
      map,
    );
    this.player.setDisplaySize(112, 92);
    this.physics.add.collider(this.player.sprite, this.collisionGroup);
    this.updatePlayerDepth();
    this.finishDecoratingDoorLatch =
      this.decorateModeActive && !this.decorateDoorwayState().clearlyAway;
    this.sleepController = new CottageSleepController(
      this,
      this.player,
      getBrowserAtmosphericTimeService(saveService),
      () => {
        this.updatePlayerDepth();
        this.syncInteractionRegistry();
      },
    );

    this.pointerInput = new PointerTouchInputAdapter();
    this.inputController = new InputController([new KeyboardInputAdapter(this), this.pointerInput]);
    if (
      shouldShowTouchMovementPad(
        globalThis.navigator?.maxTouchPoints ?? 0,
        'ontouchstart' in globalThis,
      )
    ) {
      this.touchMovementPad = new TouchMovementPad(this, this.pointerInput);
    }
    this.friendVisitManager = new CottageFriendVisitManager(
      this,
      saveService,
      homeView,
      this.pointerInput,
    );

    const camera = this.cameras.main;
    camera.setBackgroundColor('#f5dfcb');
    camera.setBounds(0, 0, map.width, map.height);
    followExplorationPlayer(this, this.player.sprite);

    this.refreshDecorateModePresentation();
    this.syncInteractionRegistry();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.closeFinishDecoratingPrompt();
      this.clearDecorateModePresentation();
      this.sleepController?.destroy();
      this.sleepController = null;
      this.friendVisitManager?.destroy();
      this.friendVisitManager = null;
      this.touchMovementPad?.destroy();
      this.touchMovementPad = null;
      this.inputController?.destroy();
      this.inputController = null;
      this.pointerInput = null;
      this.player?.destroy();
      this.player = null;
      this.collisionGroup = null;
      this.decorationService = null;
      this.homeStateObjects = [];
      this.finishDecoratingObjects = [];
      this.finishDecoratingPromptActive = false;
      this.finishDecoratingDoorLatch = false;
      this.normalInteractions = [];
      this.decorationInteractions = [];
      getSceneInteractionRegistry(this).clearOwner(COTTAGE_INTERACTION_OWNER);
      this.lifecycle = null;
      this.decorateModeActive = false;
      this.data.set(COTTAGE_DECORATE_MODE_DATA_KEY, false);
    });
  }

  public update(time: number): void {
    if (!this.inputController || !this.player) {
      return;
    }

    this.inputController.update();

    if (this.finishDecoratingPromptActive || this.sleepController?.isActive()) {
      this.player.sprite.setVelocity(0, 0);
      return;
    }

    if (!this.decorateModeActive && this.friendVisitManager?.update(this.inputController)) {
      this.player.sprite.setVelocity(0, 0);
      this.player.updatePresentation(time);
      this.updatePlayerDepth();
      this.syncInteractionRegistry();
      return;
    }

    if (this.inputController.justPressed('BACK')) {
      if (this.decorateModeActive) {
        this.setDecorateMode(false);
      } else {
        this.scene.start('TitleScene');
      }
      return;
    }

    const movement = resolvePlayerMovement(
      this.inputController.getAxis('MOVE_X'),
      this.inputController.getAxis('MOVE_Y'),
      DEFAULT_PLAYER_SPEED,
      this.player.getFacing(),
    );
    this.player.applyMovement(movement);
    this.player.updatePresentation(time);
    this.updatePlayerDepth();

    if (this.decorateModeActive) {
      this.updateDecorateDoorwayPrompt();
      if (this.finishDecoratingPromptActive) {
        this.player.sprite.setVelocity(0, 0);
      }
    }
  }

  private updatePlayerDepth(): void {
    if (!this.player || this.sleepController?.isActive()) {
      return;
    }

    const body = this.player.sprite.body as Phaser.Physics.Arcade.Body | null;
    const feetY = body?.bottom ?? this.player.sprite.y + 22;
    this.player.sprite.setDepth(worldDepthForY(feetY, 0.12));
  }

  private createNormalInteractions(homeView: CottageHomeView): readonly InteractionTarget[] {
    const treasureNames = homeView.treasureRewards.map((reward) => reward.name);
    const treasureVerb = treasureNames.length === 1 ? 'is' : 'are';
    const treasureMessage =
      treasureNames.length > 0
        ? `${treasureNames.join(' and ')} ${treasureVerb} glowing here. Your adventure is home too.`
        : 'A tiny shelf waits for special treasures from your adventures.';
    const doorAnchor = resolveCottageSemanticAnchor(COTTAGE_SEMANTIC_ANCHOR_IDS.door);
    const wonderbookAnchor = resolveCottageSemanticAnchor(COTTAGE_SEMANTIC_ANCHOR_IDS.wonderbook);
    const sleepAnchor = resolveCottageSemanticAnchor(COTTAGE_SEMANTIC_ANCHOR_IDS.sleep);
    const sofa = COTTAGE_INTERIOR_MAP.furnitureLayout.sofa;
    const fireplace = COTTAGE_INTERIOR_MAP.furnitureLayout.fireplace;
    const window = COTTAGE_INTERIOR_MAP.windowLayout[1] ?? COTTAGE_INTERIOR_MAP.windowLayout[0];
    const companionCorner = resolveCottageSemanticAnchor(
      COTTAGE_SEMANTIC_ANCHOR_IDS.companionCorner,
    );

    return [
      {
        id: 'interaction:cottage-sleep',
        directArea: { width: 258, height: 194, offsetY: -3 },
        label: 'Bed',
        actionLabel: 'Sleep',
        actionKind: 'use',
        position: sleepAnchor.position,
        interactionRadius: 82,
        priority: 40,
        result: { type: 'callback', activate: () => this.startSleep() },
      },
      {
        id: 'interaction:cottage-exit',
        directArea: { width: 214, height: 90, offsetY: 74 },
        label: 'Moonflower Glade',
        actionLabel: 'Go outside',
        actionKind: 'enter',
        position: doorAnchor.interactionPosition ?? doorAnchor.position,
        interactionRadius: COTTAGE_EXIT_RADIUS,
        priority: 30,
        result: { type: 'callback', activate: () => this.goOutside() },
      },
      {
        id: 'interaction:cottage-wonderbook',
        directArea: { width: 115, height: 110, offsetX: 135 },
        label: 'Wonderbook',
        actionLabel: 'Open book',
        actionKind: 'inspect',
        position: wonderbookAnchor.interactionPosition ?? wonderbookAnchor.position,
        interactionRadius: 150,
        priority: 28,
        result: { type: 'callback', activate: () => this.openWonderbook() },
      },
      {
        id: 'interaction:cottage-treasure-display',
        directArea: { width: 213, height: 200, offsetX: 160, offsetY: -161 },
        label: 'Treasure Shelf',
        actionLabel: 'Look',
        actionKind: 'inspect',
        position: COTTAGE_INTERIOR_MAP.treasureDisplay.approach,
        interactionRadius: 155,
        priority: 20,
        result: {
          type: 'message',
          title: 'Your Treasure Shelf',
          message: treasureMessage,
        },
      },
      {
        id: 'interaction:cottage:sofa',
        directArea: { width: 291, height: 154, offsetY: -19 },
        label: 'Cosy sofa',
        actionLabel: 'Sit',
        position: { x: sofa.x, y: sofa.y },
        interactionRadius: 125,
        priority: 10,
        result: {
          type: 'message',
          title: 'Cosy sofa',
          message:
            'The sofa gives a very serious little poof when you sit down. It is clearly proud of being the comfiest seat in the Cottage.',
        },
      },
      {
        id: 'interaction:cottage:fireplace',
        directArea: { width: 274, height: 185, offsetY: -91 },
        label: 'Cottage fire',
        actionLabel: 'Warm hooves',
        position: { x: fireplace.x, y: fireplace.y + fireplace.height / 2 },
        interactionRadius: 125,
        priority: 10,
        result: {
          type: 'message',
          title: 'Cottage fire',
          message: 'The fire pops softly and turns one ember bright gold. Warm hooves achieved.',
        },
      },
      {
        id: 'interaction:cottage:window',
        directArea: { width: 211, height: 159, offsetY: -44 },
        label: 'Moonflower window',
        actionLabel: 'Look outside',
        actionKind: 'inspect',
        position: { x: window.x, y: window.y + window.height / 2 },
        interactionRadius: 125,
        priority: 10,
        result: {
          type: 'message',
          title: 'Moonflower window',
          message:
            'Through the window you can see the Glade path and a sliver of the stream. Home looks different after every adventure.',
        },
      },
      {
        id: 'interaction:cottage:companion-corner',
        label: 'Companion corner',
        actionLabel: 'Check',
        actionKind: 'inspect',
        position: companionCorner.position,
        interactionRadius: 125,
        priority: 10,
        visible: !getBrowserSaveService().load()?.world.flags[LUMA_COMPANION_HATCHED_FLAG],
        result: {
          type: 'message',
          title: 'Companion corner',
          message:
            'A soft little corner near the bed is ready for somebody special to call home one day.',
        },
      },
    ] satisfies readonly InteractionTarget[];
  }

  private createDecorationInteractions(homeView: CottageHomeView): readonly InteractionTarget[] {
    const placementBySlotId = new Map(
      homeView.placements.map((placement) => [placement.slotId, placement] as const),
    );
    const slots: readonly CottageDecorationSlot[] = [
      ...COTTAGE_INTERIOR_MAP.decorationSlots,
      ...COTTAGE_INTERIOR_MAP.deferredDecorationSlots,
    ];

    return slots.map((slot) => {
      const placement = placementBySlotId.get(slot.id);
      return {
        id: `${DECORATION_INTERACTION_PREFIX}${slot.id}`,
        label: placement ? `${slot.label} · ${placement.name}` : slot.label,
        actionLabel: 'Decorate here',
        actionKind: 'decorate',
        position: slot.interactionPosition ?? slot.position,
        interactionRadius: 5000,
        priority: 60,
        directArea: {
          width: 86,
          height: 86,
          offsetX: slot.position.x - (slot.interactionPosition?.x ?? slot.position.x),
          offsetY: slot.position.y - (slot.interactionPosition?.y ?? slot.position.y),
          name: `cottage-decorate-hit:${slot.id}`,
        },
        result: {
          type: 'callback' as const,
          activate: () => this.openDecorationSlot(slot.id),
        },
      } satisfies InteractionTarget;
    });
  }

  private syncInteractionRegistry(): void {
    const registry = getSceneInteractionRegistry(this);
    if (this.finishDecoratingPromptActive || this.sleepController?.isActive()) {
      registry.clearOwner(COTTAGE_INTERACTION_OWNER);
      return;
    }

    const targets = this.decorateModeActive
      ? [...this.decorationInteractions]
      : [...this.normalInteractions];
    if (!this.decorateModeActive) {
      const friendInteraction = this.friendVisitManager?.getInteraction();
      if (friendInteraction) targets.push(friendInteraction);
    }
    registry.replaceOwnerTargets(COTTAGE_INTERACTION_OWNER, targets);
  }

  private goOutside(): void {
    const cottage = MOONFLOWER_GLADE_MAP.landmarks.find(
      (landmark) => landmark.id === 'moonflower-cottage',
    );
    if (cottage) {
      setMoonflowerGladePlayerSpawn(cottage.approach);
    }
    saveLocationCheckpoint(getBrowserSaveService(), MOONFLOWER_GLADE_LOCATION_ID);
    this.scene.start('MoonflowerGladeScene');
  }

  private openWonderbook(): void {
    this.scene.launch('WonderbookScene', { returnScene: 'CottageInteriorScene' });
    this.scene.pause();
  }

  private startSleep(): void {
    if (!this.sleepController?.start()) {
      return;
    }
    this.syncInteractionRegistry();
  }

  private async openDecorationSlot(slotId: string): Promise<void> {
    if (!this.decorateModeActive || !this.decorationService || !this.scene.isActive()) {
      return;
    }

    if (!this.game.scene.keys.CottageDecorateScene) {
      const { CottageDecorateScene } = await import('./CottageDecorateScene');
      this.scene.add('CottageDecorateScene', CottageDecorateScene, false);
    }

    if (!this.scene.isActive()) {
      return;
    }

    this.scene.start('CottageDecorateScene', {
      slotId,
      returnToDecorateMode: true,
      returnPosition: this.player
        ? { x: this.player.sprite.x, y: this.player.sprite.y }
        : undefined,
    });
  }

  private async openStyleEditor(): Promise<void> {
    if (!this.decorateModeActive || !this.scene.isActive()) {
      return;
    }

    if (!this.game.scene.keys.CottageStyleScene) {
      const { CottageStyleScene } = await import('./CottageStyleScene');
      this.scene.add('CottageStyleScene', CottageStyleScene, false);
    }

    if (!this.scene.isActive()) {
      return;
    }

    this.scene.start('CottageStyleScene', {
      returnToDecorateMode: true,
      returnPosition: this.player
        ? { x: this.player.sprite.x, y: this.player.sprite.y }
        : undefined,
    });
  }

  private readonly toggleDecorateMode = (): void => {
    this.setDecorateMode(!this.decorateModeActive);
  };

  private setDecorateMode(active: boolean): void {
    if (this.decorateModeActive === active) {
      return;
    }

    if (!active) {
      this.closeFinishDecoratingPrompt();
    }

    // Starting to decorate at the arrival threshold is not an attempt to leave.
    this.finishDecoratingDoorLatch = active && !this.decorateDoorwayState().clearlyAway;
    this.decorateModeActive = active;
    this.data.set(COTTAGE_DECORATE_MODE_DATA_KEY, active);
    this.refreshDecorateModePresentation();
    this.syncInteractionRegistry();
  }

  private decorateDoorwayState(): { inside: boolean; clearlyAway: boolean } {
    if (!this.player) return { inside: false, clearlyAway: true };
    const door = COTTAGE_INTERIOR_MAP.furnitureLayout.door;
    // The collision footprint is centred on the sprite (44 px high). Use its
    // authored centre here: the physics body can still be at its pre-sync
    // coordinates during scene creation or a restored editor position.
    const feetY = this.player.sprite.y + 22;
    const horizontalDistance = Math.abs(this.player.sprite.x - door.x);
    const triggerHalfWidth = door.width / 2 - 16;
    const triggerFeetY = COTTAGE_INTERIOR_MAP.roomShell.bottom - 52;
    return {
      inside: horizontalDistance <= triggerHalfWidth && feetY >= triggerFeetY,
      clearlyAway: horizontalDistance > triggerHalfWidth + 54 || feetY < triggerFeetY - 92,
    };
  }

  private updateDecorateDoorwayPrompt(): void {
    if (!this.player || !this.decorateModeActive || this.finishDecoratingPromptActive) {
      return;
    }

    const { inside, clearlyAway } = this.decorateDoorwayState();
    if (!inside) {
      if (clearlyAway) {
        this.finishDecoratingDoorLatch = false;
      }
      return;
    }

    if (this.finishDecoratingDoorLatch) {
      return;
    }

    this.finishDecoratingDoorLatch = true;
    this.openFinishDecoratingPrompt();
  }

  private openFinishDecoratingPrompt(): void {
    if (this.finishDecoratingPromptActive) {
      return;
    }

    this.finishDecoratingPromptActive = true;
    this.player?.sprite.setVelocity(0, 0);
    setInteractionModalActive(this, true);
    this.syncInteractionRegistry();

    const centreX = GAME_WIDTH / 2;
    const centreY = GAME_HEIGHT / 2;
    const backdrop = this.add
      .rectangle(centreX, centreY, GAME_WIDTH, GAME_HEIGHT, 0x241a3d, 0.38)
      .setName('cottage-finish-decorating-backdrop')
      .setScrollFactor(0)
      .setDepth(20_300)
      .setInteractive();
    const panelObjects = createConfirmationPanel(this, {
      name: 'cottage-finish-decorating-dialog',
      x: centreX,
      y: centreY,
      width: 548,
      height: 250,
      depth: 20_301,
    });
    const title = this.add
      .text(centreX, centreY - 62, 'Are you finished decorating?', {
        color: UI_DESIGN_TOKENS.colour.conceptBlueDeep,
        fontFamily: UI_DESIGN_TOKENS.typography.family,
        fontSize: '26px',
        fontStyle: 'bold',
        align: 'center',
      })
      .setName('cottage-finish-decorating-title')
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(20_302);
    const hint = this.add
      .text(
        centreX,
        centreY - 16,
        'Choose Yes to finish decorating, then you can leave the cottage.',
        {
          color: UI_DESIGN_TOKENS.colour.softInk,
          fontFamily: UI_DESIGN_TOKENS.typography.family,
          fontSize: '16px',
          align: 'center',
          wordWrap: { width: 430 },
        },
      )
      .setName('cottage-finish-decorating-hint')
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(20_302);

    const noButton = createConfirmationButton(this, {
      name: 'cottage-finish-decorating-no',
      x: centreX - 112,
      y: centreY + 70,
      width: 176,
      height: 58,
      depth: 20_302,
      label: 'No',
      variant: 'secondary',
      onActivate: () => this.closeFinishDecoratingPrompt(),
    });
    const yesButton = createConfirmationButton(this, {
      name: 'cottage-finish-decorating-yes',
      x: centreX + 112,
      y: centreY + 70,
      width: 176,
      height: 58,
      depth: 20_302,
      label: 'Yes',
      variant: 'primary',
      onActivate: () => {
        this.closeFinishDecoratingPrompt();
        this.setDecorateMode(false);
      },
    });

    this.finishDecoratingObjects.push(
      backdrop,
      ...panelObjects,
      title,
      hint,
      ...noButton.objects,
      ...yesButton.objects,
    );
  }

  private closeFinishDecoratingPrompt(): void {
    if (!this.finishDecoratingPromptActive && this.finishDecoratingObjects.length === 0) {
      return;
    }

    for (const object of this.finishDecoratingObjects) {
      object.destroy();
    }
    this.finishDecoratingObjects = [];
    this.finishDecoratingPromptActive = false;
    setInteractionModalActive(this, false);
    this.syncInteractionRegistry();
  }

  private refreshDecorateModePresentation(): void {
    this.clearDecorateModePresentation();

    if (!this.decorateModeActive) {
      return;
    }

    const slots: readonly CottageDecorationSlot[] = [
      ...COTTAGE_INTERIOR_MAP.decorationSlots,
      ...COTTAGE_INTERIOR_MAP.deferredDecorationSlots,
    ];
    const reducedMotion = isReducedMotionEnabled();

    for (const slot of slots) {
      const halo = this.add
        .circle(slot.position.x, slot.position.y, 30, DECORATE_MARKER_FILL, 0.12)
        .setName(`cottage-decorate-marker:${slot.id}`)
        .setStrokeStyle(2, DECORATE_MARKER_STROKE, 0.62)
        .setDepth(78);
      const sparkle = cottagePicture(
        this,
        'marker',
        slot.position.x,
        slot.position.y,
        79,
        `cottage-decorate-sparkle:${slot.id}`,
      );
      this.decorateModeObjects.push(halo, sparkle);
      if (!reducedMotion) {
        this.tweens.add({
          targets: halo,
          alpha: 0.28,
          scaleX: 1.1,
          scaleY: 1.1,
          duration: 1100,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      }
    }
  }

  private clearDecorateModePresentation(): void {
    for (const object of this.decorateModeObjects) {
      this.tweens.killTweensOf(object);
      object.destroy();
    }
    this.decorateModeObjects = [];
  }

  private createEnvironment(style: HomeStyleState, homeView: CottageHomeView): void {
    const wonderbookAnchor = resolveCottageSemanticAnchor(COTTAGE_SEMANTIC_ANCHOR_IDS.wonderbook);

    renderCottageRoomSurfaces(this, style);
    const unsubscribe = renderCottagePermanentFurnishings(
      this,
      style,
      homeView.placements.some((p) => p.slotId === 'cottage-slot:tea-table'),
    );
    this.lifecycle?.own(unsubscribe);

    renderWonderbookWorldProp(this, wonderbookAnchor.position);
    void this.renderStoryArchitecture();
  }

  private async renderStoryArchitecture(): Promise<void> {
    if (!this.scene.isActive()) {
      return;
    }
    renderCottageFuturePortalBay(this);
  }

  private renderHomeState(homeView: CottageHomeView): void {
    this.clearHomeStatePresentation();

    const shelf = COTTAGE_INTERIOR_MAP.treasureDisplay.position;
    // Keep the bottom ledge for the player's placed decoration. All twelve
    // rewards fit in two rows even when the ledge is in use.
    const count = homeView.treasureRewards.length;
    const rows = homeView.placements.some((p) => p.slotId === 'cottage-slot:treasure-shelf')
      ? 2
      : 3;
    const cols = Math.max(4, Math.ceil(count / rows));
    const step = 174 / cols;
    const depth = worldDepthForY(
      COTTAGE_INTERIOR_MAP.furnitureDepthAnchors['treasure-shelf'],
      0.04,
    );
    homeView.treasureRewards.forEach((reward, index) => {
      const row = Math.floor(index / cols);
      const size = Math.min(cols, count - row * cols);
      const x = shelf.x + ((index % cols) - (size - 1) / 2) * step;
      const y = shelf.y - 102 + row * 47;
      this.trackHomeStateObject(
        cottagePicture(
          this,
          reward.itemId,
          x,
          y,
          depth,
          `cottage-treasure:${reward.itemId}`,
        ).setScale(Math.min(0.45, step / 104)),
      );
    });
    if (!count)
      this.trackHomeStateObject(
        cottagePicture(this, 'spark', shelf.x, shelf.y - 57, depth).setAlpha(0.65),
      );
  }

  private renderPlacedDecorations(homeView: CottageHomeView): void {
    if (homeView.placements.length === 0) return;

    // This runs during create(), before Phaser necessarily marks the scene as
    // active. The former active-scene guard silently skipped all placed art
    // even though the saved placements and their colliders were restored.

    const allSlots: readonly CottageDecorationSlot[] = [
      ...COTTAGE_INTERIOR_MAP.decorationSlots,
      ...COTTAGE_INTERIOR_MAP.deferredDecorationSlots,
    ];

    for (const placement of homeView.placements) {
      const slot = allSlots.find((candidate) => candidate.id === placement.slotId);
      if (!slot) continue;

      const behaviour = resolveCottageDecorationPlacementBehaviour(placement.itemId, slot.category);
      const scale =
        slot.category === 'wall'
          ? 0.8
          : slot.category === 'floor'
            ? 0.9
            : slot.category === 'table'
              ? 0.62
              : 0.58;
      const art = renderCottageDecoration(
        this,
        placement.itemId,
        placement.position.x,
        placement.position.y,
        scale,
      );
      const depth =
        behaviour.mode === 'flat-floor'
          ? 6
          : behaviour.mode === 'wall-mounted'
            ? 9
            : worldDepthForY(
                placement.position.y +
                  (behaviour.mode === 'supported'
                    ? slot.id === 'cottage-slot:tea-table'
                      ? 126
                      : 80
                    : 26),
                0.24,
              );

      for (const object of art) {
        this.trackHomeStateObject(object.setDepth(depth));
      }
    }
  }

  private trackHomeStateObject<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.homeStateObjects.push(object);
    return object;
  }

  private clearHomeStatePresentation(): void {
    for (const object of this.homeStateObjects) {
      this.tweens.killTweensOf(object);
      object.destroy();
    }
    this.homeStateObjects = [];
  }

  private createCollisionMap(): Phaser.Physics.Arcade.StaticGroup {
    const collisionGroup = this.physics.add.staticGroup();

    for (const collider of COTTAGE_INTERIOR_MAP.colliders) {
      const blocker = collisionGroup.create(
        collider.x,
        collider.y,
        COLLISION_TEXTURE_KEY,
      ) as Phaser.Physics.Arcade.Image;
      blocker.setDisplaySize(collider.width, collider.height).setVisible(false).refreshBody();
      blocker.setName(`cottage-collider:${collider.id}`);
    }

    return collisionGroup;
  }

  private addDecorationColliders(homeView: CottageHomeView): void {
    if (!this.collisionGroup) return;

    const allSlots: readonly CottageDecorationSlot[] = [
      ...COTTAGE_INTERIOR_MAP.decorationSlots,
      ...COTTAGE_INTERIOR_MAP.deferredDecorationSlots,
    ];

    for (const placement of homeView.placements) {
      const slot = allSlots.find((candidate) => candidate.id === placement.slotId);
      if (!slot) continue;

      const behaviour = resolveCottageDecorationPlacementBehaviour(placement.itemId, slot.category);
      if (
        behaviour.mode !== 'freestanding' ||
        !behaviour.collisionWidth ||
        !behaviour.collisionHeight
      ) {
        continue;
      }

      const blocker = this.collisionGroup.create(
        placement.position.x,
        placement.position.y + (behaviour.collisionOffsetY ?? 0),
        COLLISION_TEXTURE_KEY,
      ) as Phaser.Physics.Arcade.Image;
      blocker
        .setDisplaySize(behaviour.collisionWidth, behaviour.collisionHeight)
        .setVisible(false)
        .refreshBody();
      blocker.setName(`cottage-decoration-collider:${placement.slotId}`);
    }
  }

  private ensureCollisionTexture(): void {
    if (this.textures.exists(COLLISION_TEXTURE_KEY)) {
      return;
    }

    const graphics = this.add.graphics();
    graphics.fillStyle(0xffffff, 1);
    graphics.fillRect(0, 0, 2, 2);
    graphics.generateTexture(COLLISION_TEXTURE_KEY, 2, 2);
    graphics.destroy();
  }
}
