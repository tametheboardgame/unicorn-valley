import Phaser from 'phaser';
import type { DiscoveryId } from '../../content/contentTypes';
import { preloadSunriseSpiral, sunriseSpiral } from '../visual/SunriseSpiralArt';
import {
  STARLIGHT_BEACH_REGION_DISCOVERY_ID,
  SUNRISE_SPIRAL_SHELL_ITEM_ID,
} from '../../content/r65StarlightBeach';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { beachPicture, createBeachFrontage, preloadBeachArt } from '../world/BeachFrontage';
import { DiscoveryService } from '../discovery/DiscoveryService';
import { InputController } from '../input/InputController';
import { KeyboardInputAdapter } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { shouldShowTouchMovementPad, TouchMovementPad } from '../input/TouchMovementPad';
import { createWalkInDoorTargets } from '../interaction/createWalkInDoorTargets';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { InventoryService } from '../inventory/InventoryService';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { PlayerEntity } from '../player/PlayerEntity';
import { followExplorationPlayer } from '../world/ExplorationCamera';
import { DEFAULT_PLAYER_SPEED, resolvePlayerMovement } from '../player/PlayerMovement';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import {
  applyGrandFinalInvitation,
  canBoardGrandFinalExpress,
  getGrandFinalQualification,
} from '../racing/GrandFinalProgression';
import { getBrowserSaveService } from '../save/browserSaveService';
import { saveLocationCheckpoint } from '../save/saveLocationCheckpoint';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { beachSurfaceSpeedAt, isInBeachStationPassage } from '../world/BeachTransportArt';
import { createGrandFinalRacerTargets, createGrandFinalTrain } from '../world/GrandFinalRailArt';
import { GRAND_FINAL_PLATFORM_BOARD_POINT } from '../world/GrandFinalRailTravel';
import { STARLIGHT_PLAYER_TEXTURE_KEY } from '../world/StarlightBeachLocation';
import {
  BEACH_ARCADE_DOOR,
  BEACH_CUP_DOOR,
  BEACH_CUP_HUB_TITLE,
  BEACH_FERRY_GATE,
  BEACH_TRANSPORT,
  STARLIGHT_BEACH_LOCATION_ID,
  STARLIGHT_BEACH_MAP,
} from '../world/StarlightBeachMap';
import { worldDepthForY } from '../world/WorldDepth';
import { ensureSceneRegistered } from './SceneManifest';

const COLLISION_TEXTURE_KEY = 'starlight-beach-collision-pixel';
const BEACH_AUDIO_SCENE_KEY = 'CrystalBrookScene';

export class StarlightBeachScene extends Phaser.Scene {
  private readonly audio = getVerticalSliceAudio();
  private openingRaceHub = false;
  private openingArcade = false;
  private grandFinalReady = false;
  private openingExpress = false;
  private updateBeach: ReturnType<typeof createBeachFrontage> | null = null;
  private inputController: InputController | null = null;
  private pointerInput: PointerTouchInputAdapter | null = null;
  private touchMovementPad: TouchMovementPad | null = null;
  private player: PlayerEntity | null = null;
  private discoveryService: DiscoveryService | null = null;
  private inventoryService: InventoryService | null = null;
  private readonly discoveryMarkers = new Map<DiscoveryId, Phaser.GameObjects.Container>();

  public constructor() {
    super('StarlightBeachScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
    preloadSunriseSpiral(this);
    preloadBeachArt(this);
  }

  public create(): void {
    this.openingExpress = false;
    this.openingArcade = false;
    this.ensureCollisionTexture();

    const saveService = getBrowserSaveService();
    const save = saveLocationCheckpoint(saveService, STARLIGHT_BEACH_LOCATION_ID);
    const loaded = saveService.loadWithResult({ repairStorage: false });
    const invitation =
      loaded.status === 'loaded' ? applyGrandFinalInvitation(loaded.save, 'world') : null;
    let invitedNow = false;
    this.grandFinalReady = false;
    if (invitation && loaded.status === 'loaded') {
      const persisted =
        invitation.save === loaded.save
          ? loaded.save
          : (() => {
              const write = saveService.saveWithResult(invitation.save);
              return write.status === 'saved' ? write.save : null;
            })();
      this.grandFinalReady = persisted !== null && canBoardGrandFinalExpress(persisted);
      invitedNow = this.grandFinalReady && invitation.ticketIssuedNow;
    }
    this.createEnvironment();
    this.discoveryService = new DiscoveryService(saveService);
    this.inventoryService = new InventoryService(saveService);
    const firstVisit = !this.discoveryService.hasDiscovery(STARLIGHT_BEACH_REGION_DISCOVERY_ID);
    if (firstVisit) {
      this.discoveryService.unlockDiscovery(STARLIGHT_BEACH_REGION_DISCOVERY_ID);
    }

    const appearance = parseUnicornAppearance(save.profile.appearance);
    createUnicornAppearanceTexture(this, STARLIGHT_PLAYER_TEXTURE_KEY, appearance);
    const map = STARLIGHT_BEACH_MAP;
    const spawn = map.playerSpawn;
    this.physics.world.setBounds(
      map.margin,
      map.margin,
      map.width - map.margin * 2,
      map.height - map.margin * 2,
    );

    const blockers = this.createCollisionMap();
    this.player = new PlayerEntity(this, spawn.x, spawn.y, STARLIGHT_PLAYER_TEXTURE_KEY, map);
    this.player.setDisplaySize(112, 92);
    this.physics.add.collider(this.player.sprite, blockers);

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

    this.createDiscoveryMarkers();
    this.createTransportTargets();

    this.cameras.main.setBackgroundColor('#9ed9e5');
    this.cameras.main.setBounds(0, 0, map.width, map.height);
    followExplorationPlayer(this, this.player.sprite);

    this.audio.enterScene(BEACH_AUDIO_SCENE_KEY);
    this.input.once('pointerdown', () => void this.audio.unlock());
    this.input.keyboard?.once('keydown', () => void this.audio.unlock());
    if (invitedNow) {
      getWorldFeedbackPresenter(this).showGuidance(
        'Congratulations! Your Grand Final Express Ticket is in your Bag. Board the train at Platform 1.',
        8000,
      );
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.shutdown());
  }

  public update(time: number): void {
    if (!this.inputController || !this.player) {
      return;
    }

    this.inputController.update();
    if (this.inputController.justPressed('BACK')) {
      this.scene.start('TitleScene');
      return;
    }

    const surfaceSpeed = beachSurfaceSpeedAt(this.player.sprite);
    this.player.applyMovement(
      resolvePlayerMovement(
        this.inputController.getAxis('MOVE_X'),
        this.inputController.getAxis('MOVE_Y'),
        DEFAULT_PLAYER_SPEED,
        this.player.getFacing(),
      ),
      surfaceSpeed,
    );
    this.updateBeach?.(
      this.player.sprite.x,
      this.player.sprite.y,
      isInBeachStationPassage(this.player.sprite),
      surfaceSpeed < 1,
    );
    this.player.updatePresentation(time);
    this.player.sprite.setDepth(worldDepthForY(this.player.sprite.y, 0.5));
    this.tryUnlockDiscoveries();
  }

  private createEnvironment(): void {
    this.updateBeach = createBeachFrontage(this, this.grandFinalReady);
    if (this.grandFinalReady) createGrandFinalTrain(this, 1580, 220, true);
  }

  private createTransportTargets(): void {
    getSceneInteractionRegistry(this).replaceOwnerTargets('beach-transport', [
      {
        id: 'interaction:starlight-station-notice',
        label: 'Station noticeboard',
        actionLabel: 'Read',
        actionKind: 'inspect',
        position: BEACH_TRANSPORT.station.position,
        interactionRadius: 112,
        priority: 24,
        result: {
          type: 'callback',
          activate: () => {
            const loaded = getBrowserSaveService().loadWithResult({ repairStorage: false });
            const count =
              loaded.status === 'loaded'
                ? getGrandFinalQualification(loaded.save).completedCount
                : 0;
            getWorldFeedbackPresenter(this).showGuidance(
              this.grandFinalReady
                ? 'Grand Final Express · Platform 1. Your return ticket is ready. Board beside the train.'
                : `Trains beyond Starlight Beach will run in a future update. Finish all 16 Cup events to unlock the Grand Final Express (${count}/16).`,
            );
          },
        },
      },
      {
        id: 'interaction:starlight-pier-chart',
        label: 'Island chart',
        actionLabel: 'Read',
        actionKind: 'inspect',
        position: BEACH_TRANSPORT.pier.position,
        interactionRadius: 110,
        priority: 24,
        result: {
          type: 'callback',
          activate: () =>
            getWorldFeedbackPresenter(this).showGuidance(
              'The islands are beyond the bay. Ferries will sail in a future update.',
            ),
        },
      },
      {
        id: 'interaction:starlight-ferry-gate',
        label: BEACH_FERRY_GATE.label,
        actionLabel: 'Inspect',
        actionKind: 'inspect',
        position: BEACH_FERRY_GATE.position,
        interactionRadius: 104,
        priority: 25,
        directArea: { width: 70, height: 136, offsetX: 64 },
        result: {
          type: 'callback',
          activate: () =>
            getWorldFeedbackPresenter(this).showGuidance(
              'The boat is not ready to sail yet. Check the island chart for future trips.',
            ),
        },
      },
      {
        id: 'interaction:beach-cup-door',
        label: BEACH_CUP_HUB_TITLE,
        actionLabel: 'Enter Race Hub',
        actionKind: 'enter',
        position: BEACH_CUP_DOOR.position,
        approachPosition: BEACH_CUP_DOOR.approach,
        interactionRadius: 145,
        priority: 25,
        directArea: { width: 136, height: 146, offsetY: -54 },
        result: { type: 'callback', activate: () => void this.enterRaceHub() },
      },
      ...createWalkInDoorTargets(
        'interaction:starlight-arcade-door',
        BEACH_TRANSPORT.arcade.label,
        'Enter Arcade',
        BEACH_ARCADE_DOOR.position,
        BEACH_ARCADE_DOOR.hitArea,
        () => void this.enterArcade(),
      ),
      ...(this.grandFinalReady
        ? [
            {
              id: 'interaction:grand-final-express-board',
              label: 'Grand Final Express',
              actionLabel: 'Board train',
              actionKind: 'enter' as const,
              position: GRAND_FINAL_PLATFORM_BOARD_POINT,
              interactionRadius: 95,
              priority: 40,
              result: { type: 'callback' as const, activate: () => void this.boardExpress() },
            },
            ...createGrandFinalRacerTargets(
              this,
              [
                { x: 1280, y: 405 },
                { x: 1420, y: 385 },
                { x: 1880, y: 415 },
              ],
              'station',
            ),
          ]
        : []),
    ]);
  }

  private async boardExpress(): Promise<void> {
    if (this.openingExpress || !this.grandFinalReady) return;
    const loaded = getBrowserSaveService().loadWithResult({ repairStorage: false });
    if (loaded.status !== 'loaded' || !canBoardGrandFinalExpress(loaded.save)) {
      getWorldFeedbackPresenter(this).showGuidance(
        'Your Grand Final Express Ticket is not ready. Check your Cup results.',
      );
      return;
    }
    this.openingExpress = true;
    try {
      await ensureSceneRegistered(this.game, 'GrandFinalExpressScene');
      if (this.scene.isActive())
        this.scene.start('GrandFinalExpressScene', { direction: 'outbound' });
    } catch {
      if (this.scene.isActive())
        getWorldFeedbackPresenter(this).showGuidance(
          'The train could not open. Try boarding again.',
        );
    } finally {
      this.openingExpress = false;
    }
  }

  private async enterRaceHub(): Promise<void> {
    if (this.openingRaceHub) return;
    this.openingRaceHub = true;
    try {
      await ensureSceneRegistered(this.game, 'BeachCupEntryScene');
      if (this.scene.isActive()) this.scene.start('BeachCupEntryScene');
    } catch {
      if (this.scene.isActive()) {
        getWorldFeedbackPresenter(this).showGuidance('The Race Hub could not open. Try again.');
      }
    } finally {
      this.openingRaceHub = false;
    }
  }

  private async enterArcade(): Promise<void> {
    if (this.openingArcade) return;
    this.openingArcade = true;
    try {
      await ensureSceneRegistered(this.game, 'StarlightArcadeScene');
      if (this.scene.isActive()) this.scene.start('StarlightArcadeScene');
    } catch {
      if (this.scene.isActive()) {
        getWorldFeedbackPresenter(this).showGuidance(
          'The Arcade could not open. Step back and try again.',
        );
      }
    } finally {
      this.openingArcade = false;
    }
  }

  private createDiscoveryMarkers(): void {
    if (!this.discoveryService) {
      return;
    }
    for (const spot of STARLIGHT_BEACH_MAP.discoverySpots) {
      if (this.discoveryService.hasDiscovery(spot.discoveryId)) {
        continue;
      }
      const spiral = spot.itemId === SUNRISE_SPIRAL_SHELL_ITEM_ID;
      const glow = this.add.circle(0, 0, 38, 0xfff2ad, spiral ? 0.48 : 0.2);
      const icon = spiral
        ? sunriseSpiral(this, 0, 0, 72)
        : spot.id === 'shell-cove'
          ? sunriseSpiral(this, 0, 0, 44)
          : beachPicture(this, spot.id, 0, 0, 0).setScale(spot.itemId ? 1.16 : 0.89);
      const marker = this.add
        .container(spot.position.x, spot.position.y, [glow, icon])
        .setDepth(worldDepthForY(spot.position.y, 0.5));
      if (spiral) {
        marker.add([
          this.add.star(-29, -17, 4, 3, 10, 0xfffcea).setStrokeStyle(1.5, 0xffb82e),
          this.add.star(28, -26, 4, 2, 7, 0xffffff).setStrokeStyle(1.5, 0xffc03d),
        ]);
      }
      marker.setName(spiral ? 'shell-cove:sunrise-spiral' : `beach-find:${spot.id}`);
      this.discoveryMarkers.set(spot.discoveryId, marker);
    }
  }

  private tryUnlockDiscoveries(): void {
    if (!this.player || !this.discoveryService || !this.inventoryService) {
      return;
    }
    for (const spot of STARLIGHT_BEACH_MAP.discoverySpots) {
      const marker = this.discoveryMarkers.get(spot.discoveryId);
      if (!marker) {
        continue;
      }
      const distance = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        spot.position.x,
        spot.position.y,
      );
      if (distance > spot.collectionRadius) {
        continue;
      }

      this.discoveryService.unlockDiscovery(spot.discoveryId);
      if (spot.itemId && this.inventoryService.getQuantity(spot.itemId) === 0) {
        this.inventoryService.addItem(spot.itemId);
      }
      marker.destroy(true);
      this.discoveryMarkers.delete(spot.discoveryId);
      this.audio.playSfx(spot.itemId ? 'collect' : 'discovery');
      // The shared discovery presenter already reports this collection.
      return;
    }
  }

  private createCollisionMap(): Phaser.Physics.Arcade.StaticGroup {
    const group = this.physics.add.staticGroup();
    for (const collider of STARLIGHT_BEACH_MAP.colliders) {
      const blocker = group.create(
        collider.x,
        collider.y,
        COLLISION_TEXTURE_KEY,
      ) as Phaser.Physics.Arcade.Image;
      blocker.setDisplaySize(collider.width, collider.height).setVisible(false).refreshBody();
    }
    return group;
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

  private shutdown(): void {
    getSceneInteractionRegistry(this).clearOwner('beach-transport');
    this.audio.leaveScene(BEACH_AUDIO_SCENE_KEY);
    this.touchMovementPad?.destroy();
    this.inputController?.destroy();
    this.player?.destroy();
    for (const marker of this.discoveryMarkers.values()) {
      marker.destroy(true);
    }
    this.discoveryMarkers.clear();
    this.touchMovementPad = null;
    this.inputController = null;
    this.pointerInput = null;
    this.player = null;
    this.discoveryService = null;
    this.inventoryService = null;
    this.updateBeach = null;
  }
}
