import Phaser from 'phaser';
import type { InteractionCondition } from '../interaction/InteractionTarget';
import { getInteractionTargetPosition } from '../interaction/InteractionTargeting';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getWalkableWorldPlayer } from '../player/PlayerEntity';
import { isPointBlocked, isPointInsideWalkableBounds } from '../world/MapTraversal';
import { WORLD_PLAYER_NAME } from '../world/WorldTraversalPolishManager';

const RESIDENT_NAME_PREFIX = 'supporting-resident:';
const MINIMUM_CENTRE_DISTANCE = 76;
const MINIMUM_CENTRE_DISTANCE_SQUARED = MINIMUM_CENTRE_DISTANCE ** 2;
const COLLISION_RELEASE_DISTANCE = 82;
const PAUSE_DISTANCE = 92;
const PAUSE_DISTANCE_SQUARED = PAUSE_DISTANCE ** 2;
const RESUME_DISTANCE = 108;
const RESUME_DISTANCE_SQUARED = RESUME_DISTANCE ** 2;
const PLAYER_EDGE_PADDING = 34;
const MOVEMENT_EPSILON = 1;

interface PausedResidentTweens {
  resident: Phaser.GameObjects.Container;
  tweens: Phaser.Tweens.Tween[];
}

interface ClickNavigationCollisionController {
  cancelNavigationForResidentCollision(
    scene: Phaser.Scene,
    residentTargetId: string,
  ): { cancelled: boolean; onArrive: (() => void) | null };
}

interface PositionedObject {
  x: number;
  y: number;
}

function findPlayer(scene: Phaser.Scene): Phaser.Physics.Arcade.Sprite | null {
  const named = scene.children.getByName(WORLD_PLAYER_NAME);
  if (named instanceof Phaser.Physics.Arcade.Sprite) {
    return named;
  }

  return (
    (scene.children.list.find(
      (object) =>
        object instanceof Phaser.Physics.Arcade.Sprite &&
        object.texture.key.startsWith('player-unicorn'),
    ) as Phaser.Physics.Arcade.Sprite | undefined) ?? null
  );
}

function isResidentContainer(
  object: Phaser.GameObjects.GameObject,
): object is Phaser.GameObjects.Container {
  return (
    object instanceof Phaser.GameObjects.Container &&
    object.active &&
    object.visible &&
    object.name.startsWith(RESIDENT_NAME_PREFIX)
  );
}

function conditionIsTrue(condition: InteractionCondition | undefined): boolean {
  if (condition === undefined) {
    return true;
  }
  return typeof condition === 'function' ? condition() : condition;
}

/**
 * Presentation-safe physical separation for visible world NPCs.
 *
 * Solid Talk targets contribute physical personal space, so core NPCs and supporting
 * residents cannot be walked through even when their visuals are owned by different scene systems.
 * Tween-driven supporting residents keep their authored routes in AmbientPopulationWorldManager;
 * this manager pauses those routes before they walk through the player, without introducing a
 * second NPC movement authority.
 */
export class ResidentCollisionManager {
  private readonly pausedTweens = new WeakMap<Phaser.GameObjects.Container, PausedResidentTweens>();

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, this.destroy, this);
  }

  private readonly update = (): void => {
    for (const scene of this.game.scene.getScenes(true)) {
      const player = findPlayer(scene);
      if (!player) {
        continue;
      }

      for (const object of scene.children.list) {
        if (isResidentContainer(object)) {
          this.syncResidentRoute(scene, player, object);
        }
      }

      getSceneInteractionRegistry(scene).forEachTarget((target) => {
        if (
          target.actionKind !== 'talk' ||
          target.blocksMovement === false ||
          !conditionIsTrue(target.visible)
        ) {
          return;
        }
        const position = getInteractionTargetPosition(target);
        this.separatePlayer(scene, player, target.id, position.x, position.y);
      });
    }
  };

  private syncResidentRoute(
    scene: Phaser.Scene,
    player: Phaser.Physics.Arcade.Sprite,
    resident: Phaser.GameObjects.Container,
  ): void {
    const dx = player.x - resident.x;
    const dy = player.y - resident.y;
    const distanceSquared = dx * dx + dy * dy;
    if (distanceSquared <= PAUSE_DISTANCE_SQUARED) {
      this.pauseResidentRoute(scene, resident);
    } else if (distanceSquared >= RESUME_DISTANCE_SQUARED) {
      this.resumeResidentRoute(resident);
    }
  }

  private separatePlayer(
    scene: Phaser.Scene,
    player: Phaser.Physics.Arcade.Sprite,
    targetId: string,
    targetX: number,
    targetY: number,
  ): void {
    const dx = player.x - targetX;
    const dy = player.y - targetY;
    const distanceSquared = dx * dx + dy * dy;
    if (distanceSquared >= MINIMUM_CENTRE_DISTANCE_SQUARED) {
      return;
    }
    const distance = Math.sqrt(distanceSquared);

    const body = player.body;
    if (!(body instanceof Phaser.Physics.Arcade.Body)) {
      return;
    }

    const velocityX = body.velocity.x;
    const velocityY = body.velocity.y;
    const speed = Math.hypot(velocityX, velocityY);
    const movingTowardTarget =
      speed > MOVEMENT_EPSILON &&
      velocityX * (targetX - player.x) + velocityY * (targetY - player.y) > 0;

    let offsetX: number;
    let offsetY: number;

    if (movingTowardTarget) {
      // Sliding around the edge prevents an NPC standing on a path from becoming a hard wall. Keep
      // the player's progress along the held movement axis and add only the minimum perpendicular
      // displacement required to restore personal space.
      const forwardX = velocityX / speed;
      const forwardY = velocityY / speed;
      const perpendicularX = -forwardY;
      const perpendicularY = forwardX;
      const parallelDistance = dx * forwardX + dy * forwardY;
      const perpendicularDistance = dx * perpendicularX + dy * perpendicularY;
      const requiredPerpendicularDistance = Math.sqrt(
        Math.max(
          0,
          COLLISION_RELEASE_DISTANCE ** 2 -
            Math.min(Math.abs(parallelDistance), COLLISION_RELEASE_DISTANCE) ** 2,
        ),
      );

      let side = Math.sign(perpendicularDistance);
      if (side === 0) {
        const bounds = scene.physics.world.bounds;
        const positiveX = targetX + perpendicularX * requiredPerpendicularDistance;
        const positiveY = targetY + perpendicularY * requiredPerpendicularDistance;
        const negativeX = targetX - perpendicularX * requiredPerpendicularDistance;
        const negativeY = targetY - perpendicularY * requiredPerpendicularDistance;
        const positiveClearance = Math.min(
          positiveX - bounds.left,
          bounds.right - positiveX,
          positiveY - bounds.top,
          bounds.bottom - positiveY,
        );
        const negativeClearance = Math.min(
          negativeX - bounds.left,
          bounds.right - negativeX,
          negativeY - bounds.top,
          bounds.bottom - negativeY,
        );
        side = positiveClearance >= negativeClearance ? 1 : -1;
      }

      offsetX = parallelDistance * forwardX + side * requiredPerpendicularDistance * perpendicularX;
      offsetY = parallelDistance * forwardY + side * requiredPerpendicularDistance * perpendicularY;
    } else {
      const safeDistance = Math.max(distance, 0.001);
      offsetX = (distance > 0.001 ? dx / safeDistance : 1) * COLLISION_RELEASE_DISTANCE;
      offsetY = (distance > 0.001 ? dy / safeDistance : 0) * COLLISION_RELEASE_DISTANCE;
    }

    const bounds = scene.physics.world.bounds;
    let nextX = Phaser.Math.Clamp(
      targetX + offsetX,
      bounds.left + PLAYER_EDGE_PADDING,
      bounds.right - PLAYER_EDGE_PADDING,
    );
    let nextY = Phaser.Math.Clamp(
      targetY + offsetY,
      bounds.top + PLAYER_EDGE_PADDING,
      bounds.bottom - PLAYER_EDGE_PADDING,
    );

    // Arcade never sweeps a reset against static bodies. If the usual separation points into a
    // building, choose the nearest clear position around the resident before moving the player.
    const map = getWalkableWorldPlayer(scene)?.traversalMap;
    if (map) {
      const padding = Math.max(body.halfWidth, body.halfHeight);
      const clear = (x: number, y: number) =>
        isPointInsideWalkableBounds(map, { x, y }, padding) &&
        !isPointBlocked({ x, y }, map.colliders, padding);
      if (!clear(nextX, nextY)) {
        const angle = Math.atan2(offsetY, offsetX);
        let safe = false;
        for (let step = 1; step <= 8 && !safe; step++) {
          for (const side of [1, -1]) {
            const turn = angle + (side * step * Math.PI) / 8;
            const x = targetX + Math.cos(turn) * COLLISION_RELEASE_DISTANCE;
            const y = targetY + Math.sin(turn) * COLLISION_RELEASE_DISTANCE;
            if (!clear(x, y)) continue;
            nextX = x;
            nextY = y;
            safe = true;
            break;
          }
        }
        if (!safe) return;
      }
    }

    // Any click-driven route must yield immediately to resident separation. Separation deliberately
    // leaves a small release margin beyond the collision threshold so the next click is not
    // cancelled again by floating-point overlap at the boundary. If this is the resident the player
    // deliberately clicked to talk to, the collision itself counts as a safe arrival.
    const clickNavigation = this.game.registry.get('click-to-move-manager') as
      | ClickNavigationCollisionController
      | undefined;
    const clickCollision = clickNavigation?.cancelNavigationForResidentCollision(
      scene,
      targetId,
    ) ?? {
      cancelled: false,
      onArrive: null,
    };

    // reset keeps Arcade physics and presentation aligned. Held/manual movement keeps its velocity
    // so the player can naturally slide around the resident. Click navigation stops cleanly instead
    // of reapplying velocity and fighting the separation correction on the next frame.
    body.reset(nextX, nextY);
    if (!clickCollision.cancelled && speed > MOVEMENT_EPSILON) {
      body.setVelocity(velocityX, velocityY);
    }
    clickCollision.onArrive?.();
  }

  private pauseResidentRoute(scene: Phaser.Scene, resident: Phaser.GameObjects.Container): void {
    if (this.pausedTweens.has(resident)) {
      return;
    }

    const tweens = scene.tweens
      .getTweensOf(resident)
      .filter((tween) => tween.isPlaying())
      .filter((tween) => {
        tween.pause();
        return true;
      });
    if (tweens.length > 0) {
      this.pausedTweens.set(resident, { resident, tweens });
    }
  }

  private resumeResidentRoute(resident: Phaser.GameObjects.Container): void {
    const paused = this.pausedTweens.get(resident);
    if (!paused) {
      return;
    }

    for (const tween of paused.tweens) {
      if (tween.isPaused() && resident.active) {
        tween.resume();
      }
    }
    this.pausedTweens.delete(resident);
  }

  private readonly destroy = (): void => {
    this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
  };
}

let manager: ResidentCollisionManager | null = null;

export function getResidentCollisionManager(game: Phaser.Game): ResidentCollisionManager {
  manager ??= new ResidentCollisionManager(game);
  return manager;
}
