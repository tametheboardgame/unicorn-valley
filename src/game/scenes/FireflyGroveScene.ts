import { paintGrove } from '../world/FireflyGroveArt';
import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { InputController } from '../input/InputController';
import { KeyboardInputAdapter } from '../input/KeyboardInputAdapter';
import { PointerTouchInputAdapter } from '../input/PointerTouchInputAdapter';
import { shouldShowTouchMovementPad, TouchMovementPad } from '../input/TouchMovementPad';
import { createWalkThroughDoorTarget } from '../interaction/createWalkThroughDoorTarget';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { preloadPaintedUnicornArt } from '../player/PaintedUnicornLoader';
import { PlayerEntity } from '../player/PlayerEntity';
import { DEFAULT_PLAYER_SPEED, resolvePlayerMovement } from '../player/PlayerMovement';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { createUnicornAppearanceTexture } from '../player/UnicornAppearanceRenderer';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getLumaCompanionMode } from '../story/LumaCompanionState';
import { WoodsDepthStoryService } from '../story/WoodsDepthStoryService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import {
  FIREFLY_GROVE_EXIT_THRESHOLD,
  FIREFLY_GROVE_MAP,
  GROVE_STOPS,
} from '../world/MicroLocationTraversalMaps';
import { FIREFLY_GROVE_STEPS, setWhisperingWoodsPlayerSpawn } from '../world/WhisperingWoodsMap';

const PLAYER_TEXTURE_KEY = 'player-unicorn-firefly-grove';

export class FireflyGroveScene extends Phaser.Scene {
  private inputController: InputController | null = null;
  private pointerInput: PointerTouchInputAdapter | null = null;
  private touchMovementPad: TouchMovementPad | null = null;
  private player: PlayerEntity | null = null;
  private story: WoodsDepthStoryService | null = null;
  private art: ReturnType<typeof paintGrove> | null = null;
  private collisionGroup: Phaser.Physics.Arcade.StaticGroup | null = null;

  public constructor() {
    super('FireflyGroveScene');
  }

  public preload(): void {
    preloadPaintedUnicornArt(this);
  }

  public create(): void {
    const saveService = getBrowserSaveService();
    const save = saveService.load() ?? saveService.createNewGame();
    this.story = new WoodsDepthStoryService(saveService, getBrowserQuestEngine());
    this.art = paintGrove(this, this.story.isGroveLit());

    createUnicornAppearanceTexture(
      this,
      PLAYER_TEXTURE_KEY,
      parseUnicornAppearance(save.profile.appearance),
    );
    this.physics.world.setBounds(65, 115, GAME_WIDTH - 130, GAME_HEIGHT - 185);
    this.player = new PlayerEntity(
      this,
      FIREFLY_GROVE_MAP.playerSpawn.x,
      FIREFLY_GROVE_MAP.playerSpawn.y,
      PLAYER_TEXTURE_KEY,
      FIREFLY_GROVE_MAP,
    );
    this.player.setDisplaySize(104, 86);
    this.collisionGroup = this.createCollisionMap();
    this.physics.add.collider(this.player.sprite, this.collisionGroup);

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
      this.interactions().map((target) => ({
        ...target,
        result: { type: 'callback', activate: () => this.activate(target.id) },
      })),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.touchMovementPad?.destroy();
      this.touchMovementPad = null;
      this.inputController?.destroy();
      this.inputController = null;
      this.pointerInput = null;
      this.player?.destroy();
      this.player = null;
      this.story = null;
      this.art = null;
      this.collisionGroup = null;
    });
  }

  public update(time: number): void {
    if (!this.inputController || !this.player) {
      return;
    }
    this.inputController.update();
    if (this.inputController.justPressed('BACK')) {
      this.leaveGrove();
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

  private interactions(): readonly InteractionTarget[] {
    return [
      createWalkThroughDoorTarget({
        id: 'interaction:firefly-grove-exit',
        doorDirection: 'down',
        label: 'Whispering Woods',
        actionLabel: 'Go outside',
        position: FIREFLY_GROVE_EXIT_THRESHOLD,
        directArea: { width: 272, height: 90, offsetY: 23 },
        priority: 30,
        result: { type: 'message', title: 'Exit', message: '' },
      }),
      {
        id: 'interaction:firefly-grove-friendly-tree',
        label: 'Ancient Friendly Tree',
        actionLabel: 'Touch the bark',
        ...GROVE_STOPS['friendly-tree'],
        priority: 20,
        result: { type: 'message', title: 'Friendly Tree', message: '' },
      },
      {
        id: 'interaction:firefly-grove-heart',
        label: 'Lantern plant',
        actionLabel: 'Watch the lights',
        ...GROVE_STOPS['heart'],
        priority: 20,
        result: { type: 'message', title: 'Lantern Plant', message: '' },
      },
      {
        id: 'interaction:firefly-grove-pool',
        label: 'Firefly pool',
        actionLabel: 'Make a ripple',
        ...GROVE_STOPS['pool'],
        result: { type: 'message', title: 'Firefly Pool', message: '' },
      },
    ];
  }

  private activate(id: string): void {
    if (id === 'interaction:firefly-grove-exit') {
      this.leaveGrove();
      return;
    }
    if (id === 'interaction:firefly-grove-friendly-tree') {
      this.art?.greet();
      if (this.story?.greetAncientTree()) {
        this.showFeedback(
          'The old trunk answers with one warm hum. Look for the lantern plant across the Grove and watch where the fireflies gather. 🌳✨',
        );
      } else {
        this.showFeedback(
          this.story?.isFernStoryComplete()
            ? 'The friendly old tree gives its familiar wooden hum. It seems pleased the Grove is still glowing.'
            : 'The bark feels warm, but Fern’s patient firefly trail should be followed before this clue makes sense.',
        );
      }
      return;
    }
    if (id === 'interaction:firefly-grove-heart') {
      this.art?.shimmer();
      if (this.story?.discoverGroveHeart()) {
        this.art?.bloom();
        this.showFeedback(
          'The lantern plant opens and the Grove stays lit. One green light drifts towards the Beach boardwalk. Coral at Shell Cove might know where it is going.',
        );
      } else {
        this.showFeedback(
          this.story?.isFernStoryComplete()
            ? 'The permanent trail outside still glows. Follow the boardwalk to Starlight Beach and look for Coral at Shell Cove.'
            : 'The lantern plant is almost ready to open. Follow Fern’s lights and touch the bark of the old tree first.',
        );
      }
      return;
    }

    this.art?.ripple();
    const following = getLumaCompanionMode(getBrowserSaveService().load()) === 'following';
    if (this.story?.isGroveLit()) {
      this.showFeedback(
        'Plip! A ripple crosses the pool and the settled fireflies brighten one after another.',
      );
    } else {
      this.showFeedback(
        following
          ? 'Luma’s star draws three fireflies towards the lantern plant. If Fern’s trail is still quiet, try the old tree first.'
          : 'Three fireflies leave the pool for the lantern plant. If Fern’s trail is still quiet, try the old tree first.',
      );
    }
  }

  private leaveGrove(): void {
    setWhisperingWoodsPlayerSpawn(FIREFLY_GROVE_STEPS);
    this.scene.start('WhisperingWoodsScene');
  }

  private showFeedback(message: string): void {
    getWorldFeedbackPresenter(this).showGuidance(message);
  }

  private createCollisionMap(): Phaser.Physics.Arcade.StaticGroup {
    const key = 'firefly-grove-collision-pixel';
    if (!this.textures.exists(key)) {
      const graphics = this.add.graphics().fillStyle(0xffffff).fillRect(0, 0, 2, 2);
      graphics.generateTexture(key, 2, 2).destroy();
    }
    const group = this.physics.add.staticGroup();
    for (const collider of FIREFLY_GROVE_MAP.colliders) {
      const blocker = group.create(collider.x, collider.y, key) as Phaser.Physics.Arcade.Image;
      blocker.setDisplaySize(collider.width, collider.height).setVisible(false).refreshBody();
      blocker.setName(`firefly-grove-collider:${collider.id}`);
    }
    return group;
  }
}
