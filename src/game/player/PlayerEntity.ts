import Phaser from 'phaser';
import { explorationSpeedMultiplier, isExplorationGallopHeld } from '../input/ExplorationGallop';
import { isExplorationMovementBlocked } from '../input/ExplorationMovementBlocker';
import { getBrowserSaveService } from '../save/browserSaveService';
import { followUnicornNameTag } from '../ui/CharacterNameTag';
import type { TraversalMapDefinition } from '../world/MapTraversal';
import { consumeWorldArrivalFacing } from '../world/WorldArrivalState';
import { WORLD_PLAYER_NAME } from '../world/WorldTraversalPolishManager';
import { getPaintedUnicornArt } from './PaintedUnicornRuntime';
import { normaliseUnicornName, parseUnicornAppearance } from './UnicornAppearance';
import { createUnicornAppearanceTexture } from './UnicornAppearanceRenderer';
import {
  frameRateAdjustedMovementResponse,
  type PlayerFacing,
  type PlayerMotionState,
  type PlayerMovementCommand,
} from './PlayerMovement';
import {
  getUnicornProductionTextureKey,
  UnicornGaitClock,
  type UnicornProductionPose,
} from './UnicornProductionArt';

const MOVEMENT_DETAIL_NAME = 'world-movement-detail';
const PLAYER_BODY_WIDTH = 68;
const PLAYER_BODY_HEIGHT = 44;
// A 92 px exploration frame needs this lift to match the residents' 109 px frames.
const PAINTED_EXPLORATION_SCALE = 1.18;
type NavigationMovementResolver = (manual: PlayerMovementCommand) => PlayerMovementCommand | null;
const PLAYER_ENTITIES = new WeakMap<Phaser.Physics.Arcade.Sprite, PlayerEntity>();

export class PlayerEntity {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  public readonly traversalMap: TraversalMapDefinition | null;

  private readonly renameTag: ReturnType<typeof followUnicornNameTag>;
  private facing: PlayerFacing = 'down';
  private motionState: PlayerMotionState = 'idle';
  private lastStepEffectAt = -1000;
  private stepIndex = 0;
  private readonly gaitClock = new UnicornGaitClock();
  private activeProductionPose: UnicornProductionPose = 'idle';
  private navigationResolver: NavigationMovementResolver | null = null;
  private readonly worldMovementIntent = { x: 0, y: 0 };

  public constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly textureKey: string,
    map: TraversalMapDefinition | 'diagnostic',
  ) {
    if (
      map === 'diagnostic' &&
      !['MovementTestScene', 'DialogueTestScene'].includes(scene.scene.key)
    ) {
      throw new Error(`Walkable player in ${scene.scene.key} requires a traversal map.`);
    }
    const bounds = scene.physics.world.bounds;
    this.traversalMap =
      map === 'diagnostic'
        ? null
        : {
            ...map,
            walkableBounds: {
              x: bounds.x,
              y: bounds.y,
              width: bounds.width,
              height: bounds.height,
            },
          };
    this.sprite = scene.physics.add.sprite(x, y, textureKey);
    PLAYER_ENTITIES.set(this.sprite, this);
    this.sprite.setName(WORLD_PLAYER_NAME);
    this.sprite.setDepth(20);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setData('production-art', true);
    this.sprite.setData('world-movement-intent', this.worldMovementIntent);
    this.sprite.setData('production-art-pose', 'idle');

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(PLAYER_BODY_WIDTH, PLAYER_BODY_HEIGHT, true);

    this.setFacing(consumeWorldArrivalFacing(scene.scene.key) ?? 'down');
    const name = normaliseUnicornName(getBrowserSaveService().load()?.profile.name ?? '');
    this.renameTag = followUnicornNameTag(this.sprite, name, 0xffdb84);
  }

  public setDisplaySize(width: number, height: number, presentationScale = 1): void {
    const painter = getPaintedUnicornArt(this.scene);
    const painted = painter?.isPaintedUnicornTexture(this.sprite.texture) ?? false;
    const scale = presentationScale * (painted ? PAINTED_EXPLORATION_SCALE : 1);
    const hoofOffset = painted && painter ? painter.PAINTED_UNICORN_IDLE_HOOF_ORIGIN - 0.5 : 0;
    this.sprite
      .setDisplaySize(width * scale, height * scale)
      .setOrigin(0.5, 0.5 + hoofOffset * (1 - 1 / scale));

    // Keep the collision footprint and its centre independent of the art size and origin.
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const bodyWidth = PLAYER_BODY_WIDTH / scale;
    const bodyHeight = PLAYER_BODY_HEIGHT / scale;
    body.setSize(bodyWidth, bodyHeight, false);
    body.setOffset(
      this.sprite.displayOriginX - bodyWidth / 2,
      this.sprite.displayOriginY - bodyHeight / 2,
    );
  }

  public setNavigationResolver(resolve: NavigationMovementResolver | null): void {
    this.navigationResolver = resolve;
  }

  public applyMovement(command: PlayerMovementCommand, surfaceSpeed = 1): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (isExplorationMovementBlocked(this.scene)) {
      this.motionState = 'idle';
      this.worldMovementIntent.x = 0;
      this.worldMovementIntent.y = 0;
      this.sprite.setVelocity(0, 0);
      return;
    }

    const navigation = this.navigationResolver?.(command);
    const movement = navigation ?? command;
    this.worldMovementIntent.x = movement.velocityX;
    this.worldMovementIntent.y = movement.velocityY;
    this.setFacing(movement.facing);
    this.motionState = movement.motionState;

    const baseResponse = movement.motionState === 'moving' ? 0.34 : 0.56;
    // Click paths retain their precise waypoint steering; manual input keeps its smoothing.
    const response = navigation
      ? 1
      : frameRateAdjustedMovementResponse(baseResponse, this.scene.game.loop.delta);
    const multiplier = explorationSpeedMultiplier(
      this.scene.scene.key,
      isExplorationGallopHeld(this.scene.scene.key),
    );
    const targetVelocityX = movement.velocityX * multiplier * surfaceSpeed;
    const targetVelocityY = movement.velocityY * multiplier * surfaceSpeed;
    let velocityX = Phaser.Math.Linear(body.velocity.x, targetVelocityX, response);
    let velocityY = Phaser.Math.Linear(body.velocity.y, targetVelocityY, response);

    if (targetVelocityX === 0 && Math.abs(velocityX) < 4) {
      velocityX = 0;
    }
    if (targetVelocityY === 0 && Math.abs(velocityY) < 4) {
      velocityY = 0;
    }

    this.sprite.setVelocity(velocityX, velocityY);
  }

  public updatePresentation(time: number): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    const galloping = isExplorationGallopHeld(this.scene.scene.key);
    this.applyProductionPose(this.gaitClock.pose(this.motionState, speed, time, galloping));

    if (this.motionState === 'moving' || speed > 24) {
      const gait = Math.sin(time * (galloping ? 0.032 : 0.024));
      const directionalLean = Phaser.Math.Clamp(body.velocity.x / 300, -1, 1) * 1.15;
      this.sprite.setAngle(gait * (galloping ? 1.25 : 0.8) + directionalLean);

      if (speed > 80 && time - this.lastStepEffectAt >= (galloping ? 130 : 185)) {
        this.createStepEffect();
        this.lastStepEffectAt = time;
      }
      return;
    }

    this.sprite.setAngle(Math.sin(time * 0.004) * 0.28);
  }

  public refreshProfile(name: string, appearance: Record<string, string>): void {
    createUnicornAppearanceTexture(this.scene, this.textureKey, parseUnicornAppearance(appearance));
    this.refreshTexture();
    this.renameTag?.(name);
  }

  public refreshTexture(): void {
    const texture = getUnicornProductionTextureKey(this.textureKey, this.activeProductionPose);
    if (this.scene.textures.exists(texture)) {
      this.sprite.setTexture(texture);
    }
  }

  public getFacing(): PlayerFacing {
    return this.facing;
  }

  public setFacing(facing: PlayerFacing): void {
    this.facing = facing;
    this.sprite.setData('player-facing', facing);

    if (facing === 'left') {
      this.sprite.setFlipX(true);
    } else if (facing === 'right') {
      this.sprite.setFlipX(false);
    }
  }

  public getMotionState(): PlayerMotionState {
    return this.motionState;
  }

  public destroy(): void {
    PLAYER_ENTITIES.delete(this.sprite);
    this.sprite.destroy();
  }

  private applyProductionPose(pose: UnicornProductionPose): void {
    if (pose === this.activeProductionPose) {
      return;
    }

    const nextTexture = getUnicornProductionTextureKey(this.textureKey, pose);
    if (!this.scene.textures.exists(nextTexture)) {
      return;
    }

    this.activeProductionPose = pose;
    this.sprite.setTexture(nextTexture);
    this.sprite.setData('production-art-pose', pose);
  }

  private createStepEffect(): void {
    const alternate = this.stepIndex % 2 === 0 ? -1 : 1;
    this.stepIndex += 1;

    let x = this.sprite.x + alternate * 18;
    let y = this.sprite.y + 34;

    if (this.facing === 'left') {
      x += 28;
    } else if (this.facing === 'right') {
      x -= 28;
    } else if (this.facing === 'up') {
      y += 20;
    } else {
      y -= 4;
    }

    const puff = this.scene.add
      .ellipse(x, y, 28, 12, 0xe7d2a4, 0.34)
      .setDepth(this.sprite.depth - 0.35)
      .setName(MOVEMENT_DETAIL_NAME);
    const sparkle = this.scene.add
      .circle(x + alternate * 8, y - 8, 5, 0xffeda0, 0.7)
      .setDepth(this.sprite.depth - 0.3)
      .setName(MOVEMENT_DETAIL_NAME);

    this.scene.tweens.add({
      targets: puff,
      alpha: 0,
      scaleX: 1.7,
      scaleY: 1.35,
      duration: 320,
      ease: 'Sine.Out',
      onComplete: () => puff.destroy(),
    });
    this.scene.tweens.add({
      targets: sparkle,
      alpha: 0,
      y: y - 15,
      scale: 0.35,
      duration: 300,
      ease: 'Sine.Out',
      onComplete: () => sparkle.destroy(),
    });
  }
}

export function getPlayerEntityFacing(sprite: Phaser.Physics.Arcade.Sprite): PlayerFacing | null {
  return PLAYER_ENTITIES.get(sprite)?.getFacing() ?? null;
}

export function setPlayerEntityFacing(
  sprite: Phaser.Physics.Arcade.Sprite,
  facing: PlayerFacing,
): boolean {
  const entity = PLAYER_ENTITIES.get(sprite);
  if (!entity) {
    return false;
  }
  entity.setFacing(facing);
  return true;
}

export function bindPlayerEntityNavigation(
  sprite: Phaser.Physics.Arcade.Sprite,
  resolve: NavigationMovementResolver | null,
): void {
  PLAYER_ENTITIES.get(sprite)?.setNavigationResolver(resolve);
}

/** One on-foot player and its actual traversal geometry, shared by walking and companions. */
export function getWalkableWorldPlayer(scene: Phaser.Scene): PlayerEntity | undefined {
  const sprite = scene.children.getByName(WORLD_PLAYER_NAME);
  const player =
    sprite instanceof Phaser.Physics.Arcade.Sprite ? PLAYER_ENTITIES.get(sprite) : undefined;
  return player?.traversalMap ? player : undefined;
}
