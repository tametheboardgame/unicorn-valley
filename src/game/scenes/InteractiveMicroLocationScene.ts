import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { InputController } from '../input/InputController';
import { KeyboardInputAdapter } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { shouldShowTouchMovementPad, TouchMovementPad } from '../input/TouchMovementPad';
import { isInteractionModalActive } from '../interaction/InteractionModalState';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { PlayerEntity } from '../player/PlayerEntity';
import { DEFAULT_PLAYER_SPEED, resolvePlayerMovement } from '../player/PlayerMovement';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import type { CollisionRectangle, WalkableBounds, WalkableEllipse } from '../world/MapTraversal';

export interface MicroLocationRuntimeOptions {
  playerTextureKey: string;
  worldBounds: WalkableBounds;
  playerSpawn?: { x: number; y: number };
  walkableEllipse?: WalkableEllipse;
  colliders?: readonly CollisionRectangle[];
}

export abstract class InteractiveMicroLocationScene extends Phaser.Scene {
  private inputController: InputController | null = null;
  private pointerInput: PointerTouchInputAdapter | null = null;
  private touchMovementPad: TouchMovementPad | null = null;
  private player: PlayerEntity | null = null;
  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  protected initialiseMicroLocation(options: MicroLocationRuntimeOptions): void {
    const saveService = getBrowserSaveService();
    const save = saveService.load() ?? saveService.createNewGame();
    createUnicornAppearanceTexture(
      this,
      options.playerTextureKey,
      parseUnicornAppearance(save.profile.appearance),
    );
    const bounds = options.worldBounds;
    this.physics.world.setBounds(bounds.x, bounds.y, bounds.width, bounds.height);
    const spawn = options.playerSpawn ?? { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 150 };
    const colliders = options.colliders ?? [];
    this.player = new PlayerEntity(this, spawn.x, spawn.y, options.playerTextureKey, {
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      margin: 0,
      playerSpawn: spawn,
      colliders,
      walkableEllipse: options.walkableEllipse,
    });
    this.player.setDisplaySize(104, 86);
    if (colliders.length) {
      const blockers = this.physics.add.staticGroup();
      const key = 'micro-location-collision-pixel';
      if (!this.textures.exists(key)) {
        const graphics = this.add.graphics().fillStyle(0xffffff).fillRect(0, 0, 2, 2);
        graphics.generateTexture(key, 2, 2).destroy();
      }
      for (const collider of colliders) {
        const blocker = blockers.create(collider.x, collider.y, key) as Phaser.Physics.Arcade.Image;
        blocker.setDisplaySize(collider.width, collider.height).setVisible(false).refreshBody();
        blocker.setName(`micro-location-collider:${collider.id}`);
      }
      this.physics.add.collider(this.player.sprite, blockers);
    }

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
    getSceneInteractionRegistry(this).replaceOwnerTargets(
      'local-interactions',
      this.getMicroLocationInteractions().map((target) => ({
        ...target,
        result: {
          type: 'callback',
          activate: () => this.activateMicroLocationInteraction(target.id),
        },
      })),
    );

    const ellipse = options.walkableEllipse;
    const constrainToFloor = () => {
      const body = this.player?.sprite.body as Phaser.Physics.Arcade.Body | undefined;
      if (!ellipse || !body) return;
      const dx = body.center.x - ellipse.x;
      const dy = body.center.y - ellipse.y;
      const distance = Math.hypot(dx / ellipse.radiusX, dy / ellipse.radiusY);
      if (distance <= 1) return;

      const x = dx / distance;
      const y = dy / distance;
      const normalX = x / ellipse.radiusX ** 2;
      const normalY = y / ellipse.radiusY ** 2;
      const velocityX = body.velocity.x;
      const velocityY = body.velocity.y;
      const outward =
        Math.max(0, velocityX * normalX + velocityY * normalY) / (normalX ** 2 + normalY ** 2);
      body.position.x += x - dx;
      body.position.y += y - dy;
      body.updateCenter();
      body.setVelocity(velocityX - outward * normalX, velocityY - outward * normalY);
    };
    if (ellipse) this.physics.world.on(Phaser.Physics.Arcade.Events.WORLD_STEP, constrainToFloor);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.physics.world?.off(Phaser.Physics.Arcade.Events.WORLD_STEP, constrainToFloor);
      this.destroyMicroLocationRuntime();
    });
  }

  public update(time: number): void {
    if (!this.inputController || !this.player) {
      return;
    }
    this.inputController.update();
    if (isInteractionModalActive(this)) {
      this.player.sprite.setVelocity(0, 0);
      return;
    }
    if (this.inputController.justPressed('BACK')) {
      this.leaveMicroLocation();
      return;
    }

    this.player.applyMovement(
      resolvePlayerMovement(
        this.inputController.getAxis('MOVE_X'),
        this.inputController.getAxis('MOVE_Y'),
        DEFAULT_PLAYER_SPEED,
        this.player.getFacing(),
      ),
    );
    this.player.updatePresentation(time);
  }

  protected showMicroLocationFeedback(message: string): void {
    getWorldFeedbackPresenter(this).showGuidance(message);
  }

  protected abstract getMicroLocationInteractions(): readonly InteractionTarget[];
  protected abstract activateMicroLocationInteraction(id: string): void;
  protected abstract leaveMicroLocation(): void;

  protected onMicroLocationShutdown(): void {}

  private destroyMicroLocationRuntime(): void {
    this.touchMovementPad?.destroy();
    this.touchMovementPad = null;
    this.inputController?.destroy();
    this.inputController = null;
    this.pointerInput = null;
    this.player?.destroy();
    this.player = null;
    this.onMicroLocationShutdown();
  }
}
