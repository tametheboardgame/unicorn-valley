import Phaser from 'phaser';
import { LUMA_CHARACTER_ID } from '../../content/r4EggArc';
import { HOLLOW_TREE_HEART_DISCOVERY_ID } from '../../content/r6GladeHomeContent';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { gameEventBus } from '../events/GameEventBus';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getPlayerEntityFacing, getWalkableWorldPlayer } from '../player/PlayerEntity';
import type { PlayerFacing } from '../player/PlayerMovement';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import {
  COTTAGE_SEMANTIC_ANCHOR_IDS,
  resolveCottageSemanticAnchor,
} from '../world/CottageSemanticAnchors';
import {
  isPointBlocked,
  isPointInsideWalkableBounds,
  type TraversalMapDefinition,
} from '../world/MapTraversal';
import { MOONFLOWER_GLADE_MAP } from '../world/MoonflowerGladeMap';
import { worldDepthForY } from '../world/WorldDepth';
import { WORLD_PLAYER_NAME } from '../world/WorldTraversalPolishManager';
import {
  getLumaCompanionMode,
  LUMA_STAYS_HOME_FLAG,
  type LumaCompanionMode,
} from './LumaCompanionState';
import { LUMA_SPRITE_TEXTURE_KEY } from './LumaSpriteAsset';

const LUMA_NEST = resolveCottageSemanticAnchor(COTTAGE_SEMANTIC_ANCHOR_IDS.lumaNest);

const COTTAGE = 'CottageInteriorScene';
const INTERACTION_OWNER = 'luma-companion';
const FOLLOW_DISTANCE = 118;
const RESTING_CLEARANCE = 78;
const TALK_DISTANCE = 150;
const FACING_VECTORS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
} as const satisfies Record<PlayerFacing, { x: number; y: number }>;

export class LumaCompanionWorldManager {
  private actor: Phaser.GameObjects.Container | null = null;
  private nest: Phaser.GameObjects.Graphics | null = null;
  private scene: Phaser.Scene | null = null;
  private mode: LumaCompanionMode = 'unhatched';
  private needsSaveRead = true;
  private readonly saveService = getBrowserSaveService();
  private readonly unsubscribe = gameEventBus.on('SAVE_COMPLETED', () => {
    this.needsSaveRead = true;
  });

  public constructor(private readonly game: Phaser.Game) {}

  public update(): void {
    const activeScene = this.game.scene
      .getScenes(true)
      .find((scene) => getWalkableWorldPlayer(scene));
    if (!activeScene) {
      this.clear();
      return;
    }

    const sceneChanged = this.scene !== activeScene;
    const previousMode = this.mode;
    if (sceneChanged || this.needsSaveRead) {
      this.mode = getLumaCompanionMode(
        this.saveService.loadWithResult({ repairStorage: false }).save,
      );
      this.needsSaveRead = false;
    }
    if (sceneChanged || previousMode !== this.mode) {
      this.clear();
      this.scene = activeScene;
      activeScene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.clear, this);
      this.registerInteractions(activeScene);
      if (this.mode !== 'unhatched' && activeScene.sys.settings.key === COTTAGE) {
        this.nest = this.createNest(activeScene);
      }
    }

    if (
      this.mode === 'unhatched' ||
      (this.mode === 'home' && activeScene.sys.settings.key !== COTTAGE)
    ) {
      return;
    }
    if (this.mode === 'home') {
      this.actor ??= this.createActor(activeScene, LUMA_NEST.position.x, LUMA_NEST.position.y);
      return;
    }

    const world = getWalkableWorldPlayer(activeScene);
    if (world?.traversalMap) this.followPlayer(activeScene, world.sprite, world.traversalMap);
  }

  private followPlayer(
    scene: Phaser.Scene,
    player: Phaser.Physics.Arcade.Sprite,
    map: TraversalMapDefinition,
  ): void {
    const facing = FACING_VECTORS[getPlayerEntityFacing(player) ?? 'down'];
    const canStandAt = (x: number, y: number) =>
      isPointInsideWalkableBounds(map, { x, y }, 14) &&
      !isPointBlocked({ x, y }, map.colliders, 14);
    const nearbyStand = () => {
      for (const distance of [FOLLOW_DISTANCE, RESTING_CLEARANCE, 48]) {
        for (const [dx, dy] of [
          [-facing.x, -facing.y],
          [facing.y, -facing.x],
          [-facing.y, facing.x],
          [facing.x, facing.y],
        ]) {
          const x = player.x + dx * distance;
          const y = player.y + dy * distance;
          if (canStandAt(x, y)) return { x, y };
        }
      }
      return { x: player.x, y: player.y };
    };
    if (!this.actor?.active) {
      const { x, y } = nearbyStand();
      this.actor = this.createActor(scene, x, y);
    }

    const actor = this.actor;
    const previousX = actor.x;
    const dx = actor.x - player.x;
    const dy = actor.y - player.y;
    const distance = Math.hypot(dx, dy);
    const velocity = player.body?.velocity;
    const resting = !velocity || Math.hypot(velocity.x, velocity.y) < 8;

    // Keep her position when the player turns. Running away pulls her after the player;
    // doubling back and stopping close lets her make a little room.
    if (distance > FOLLOW_DISTANCE || (resting && distance < RESTING_CLEARANCE)) {
      const spacing = distance > FOLLOW_DISTANCE ? FOLLOW_DISTANCE : RESTING_CLEARANCE;
      const x = player.x + (distance ? dx / distance : -facing.x) * spacing;
      const y = player.y + (distance ? dy / distance : -facing.y) * spacing;
      const blend = distance > 320 ? 1 : 1 - Math.exp(-this.game.loop.delta / 90);
      const nextX = Phaser.Math.Linear(actor.x, x, blend);
      const nextY = Phaser.Math.Linear(actor.y, y, blend);
      if (canStandAt(nextX, nextY)) {
        actor.setPosition(nextX, nextY);
      } else if (distance > FOLLOW_DISTANCE * 1.7 || !canStandAt(actor.x, actor.y)) {
        const stand = nearbyStand();
        actor.setPosition(stand.x, stand.y);
      }
    }
    const body = actor.getByName('luma-companion-body');
    if (body instanceof Phaser.GameObjects.Image) {
      const stepX = actor.x - previousX;
      const lookX = player.x - actor.x;
      if (Math.abs(stepX) > 0.1) body.setFlipX(stepX < 0);
      else if (Math.abs(lookX) > 16) body.setFlipX(lookX < 0);
    }
    actor.setDepth(Math.max(10, player.depth - 1));
  }

  public destroy(): void {
    this.unsubscribe();
    this.clear();
  }

  private registerInteractions(scene: Phaser.Scene): void {
    if (this.mode === 'unhatched') return;
    const targets: InteractionTarget[] = [];
    if (scene.sys.settings.key === COTTAGE) targets.push(this.homeChoice(scene));
    if (this.mode === 'following') {
      targets.push(this.talkTarget(scene));
      if (scene.sys.settings.key === 'MoonflowerGladeScene') {
        const clue = this.gladeClue(scene);
        if (clue) targets.push(clue);
      }
    }
    getSceneInteractionRegistry(scene).replaceOwnerTargets(INTERACTION_OWNER, targets);
  }

  private talkTarget(scene: Phaser.Scene): InteractionTarget {
    return {
      id: 'interaction:luma:talk',
      label: 'Luma',
      actionLabel: 'Talk',
      actionKind: 'talk',
      blocksMovement: false,
      position: () => this.actor ?? LUMA_NEST.position,
      interactionRadius: TALK_DISTANCE,
      directArea: { width: 58, height: 60, offsetY: -6 },
      visible: () => {
        const actor = this.actor;
        const player = scene.children.getByName(WORLD_PLAYER_NAME);
        if (!actor?.active || !(player instanceof Phaser.Physics.Arcade.Sprite)) return false;
        const facing = FACING_VECTORS[getPlayerEntityFacing(player) ?? 'down'];
        const dx = actor.x - player.x;
        const dy = actor.y - player.y;
        const distance = Math.hypot(dx, dy);
        return distance <= TALK_DISTANCE && facing.x * dx + facing.y * dy > 0.65 * distance;
      },
      result: {
        type: 'callback',
        activate: () => {
          if (!this.actor?.active) return;
          if (scene.sys.settings.key === COTTAGE) {
            const { x, y } = this.actor;
            getWorldFeedbackPresenter(scene).showReaction('Lum… Luma!', { x, y }, 2400);
            return;
          }
          getWorldConversationPresenter().startChoice(
            scene,
            LUMA_CHARACTER_ID,
            'Luma',
            'Lum… Luma!',
            [
              { id: 'keep-exploring', label: 'Keep exploring' },
              { id: 'send-home', label: 'Send home' },
            ],
            {
              onChoice: (choice) => {
                if (choice === 'send-home') this.setHomePreference(scene, true);
              },
            },
          );
        },
      },
    };
  }

  private homeChoice(scene: Phaser.Scene): InteractionTarget {
    const staysHome = this.mode === 'home';
    return {
      id: 'interaction:luma:home-choice',
      label: 'Luma’s nest',
      actionLabel: staysHome ? 'Come with me' : 'Stay home',
      actionKind: 'interact',
      position: LUMA_NEST.position,
      approachPosition: LUMA_NEST.interactionPosition,
      interactionRadius: 112,
      priority: 20,
      directArea: { width: 80, height: 72 },
      result: { type: 'callback', activate: () => this.setHomePreference(scene, !staysHome) },
    };
  }

  private gladeClue(scene: Phaser.Scene): InteractionTarget | null {
    const tree = MOONFLOWER_GLADE_MAP.landmarks.find(({ id }) => id === 'hollow-tree');
    if (!tree) return null;
    return {
      id: 'interaction:luma:hollow-tree-clue',
      label: 'Luma',
      actionLabel: 'Ask for a clue',
      actionKind: 'interact',
      position: { x: tree.approach.x - 100, y: tree.approach.y + 70 },
      interactionRadius: 85,
      worldAffordance: true,
      priority: 5,
      visible: () => this.actor?.active === true,
      result: {
        type: 'callback',
        activate: () => {
          const save = this.saveService.loadWithResult({ repairStorage: false }).save;
          const foundLight = save?.collections.discoveryIds.includes(
            HOLLOW_TREE_HEART_DISCOVERY_ID,
          );
          getWorldFeedbackPresenter(scene).showGuidance(
            foundLight
              ? 'Luma remembers the tree’s light. Your Star Jar can glow at home in the Cottage.'
              : 'Luma’s star twinkles towards the spiral marks on the Hollow Tree. Look by the roots.',
          );
        },
      },
    };
  }

  private setHomePreference(scene: Phaser.Scene, staysHome: boolean): void {
    const save = this.saveService.loadWithResult({ repairStorage: false }).save;
    if (!save || getLumaCompanionMode(save) === 'unhatched') return;
    const result = this.saveService.saveWithResult({
      ...save,
      world: {
        ...save.world,
        flags: { ...save.world.flags, [LUMA_STAYS_HOME_FLAG]: staysHome },
      },
    });
    if (result.status !== 'saved') {
      getWorldFeedbackPresenter(scene).showGuidance('Could not save Luma’s choice. Try again.');
      return;
    }
    getWorldFeedbackPresenter(scene).showGuidance(
      staysHome
        ? 'Luma will wait in her nest at Moonflower Cottage.'
        : 'Luma is coming with you again!',
    );
  }

  private createNest(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
    const { x, y } = LUMA_NEST.position;
    const nest = scene.add
      .graphics({ x, y })
      .setName('luma-cottage-nest')
      .setDepth(worldDepthForY(y, -0.2));
    nest.fillStyle(0x5d4056, 0.16);
    nest.fillEllipse(0, 13, 108, 61);
    nest.fillStyle(0xa97147);
    nest.fillEllipse(0, 5, 100, 66);
    nest.fillStyle(0xd49d67);
    nest.fillEllipse(0, 1, 100, 62);
    nest.lineStyle(2, 0x8e5d43);
    nest.strokeEllipse(0, 1, 100, 62);
    nest.fillStyle(0x835a51);
    nest.fillEllipse(0, -4, 88, 48);
    nest.fillStyle(0x9b75b1);
    nest.fillEllipse(0, 0, 83, 43);
    nest.fillStyle(0xe2c6ed);
    nest.fillEllipse(0, -5, 81, 39);
    nest.fillStyle(0xf6e3f2, 0.62);
    nest.fillEllipse(-12, -12, 48, 12);
    nest.lineStyle(2, 0xffe2a8, 0.9);
    for (let x = -36; x <= 36; x += 8) {
      const rimY = 23 + 6 * (1 - (x / 40) ** 2);
      nest.lineBetween(x - 2, rimY - 3, x + 2, rimY + 1);
    }
    return nest;
  }

  private createActor(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
    const glow = scene.add.circle(0, 0, 27, 0xffef9a, 0.17);
    const body = scene.textures.exists(LUMA_SPRITE_TEXTURE_KEY)
      ? scene.add.image(0, -6, LUMA_SPRITE_TEXTURE_KEY).setDisplaySize(54, 54)
      : scene.add.ellipse(0, 0, 44, 38, 0xcbb8eb).setStrokeStyle(2, 0x7a62a4, 0.75);
    body.setName('luma-companion-body');
    const actor = scene.add
      .container(x, y, [glow, body])
      .setName('luma-valley-companion')
      .setDepth(worldDepthForY(y));
    if (!isReducedMotionEnabled()) {
      scene.tweens.add({
        targets: glow,
        alpha: 0.31,
        duration: 980,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    }
    return actor;
  }

  private clear(): void {
    if (this.scene) {
      this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.clear, this);
      getSceneInteractionRegistry(this.scene).clearOwner(INTERACTION_OWNER);
    }
    if (this.actor?.active) {
      this.scene?.tweens.killTweensOf(this.actor.list);
      this.actor.destroy(true);
    }
    this.actor = null;
    if (this.nest?.active) this.nest.destroy();
    this.nest = null;
    this.scene = null;
  }
}
