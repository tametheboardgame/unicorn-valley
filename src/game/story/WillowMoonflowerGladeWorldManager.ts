import Phaser from 'phaser';
import { seedPlants as COLLECTIBLES } from '../world/MoonflowerCycle';
import { WILLOW_MOONFLOWERS_QUEST_ID } from '../../content/r2Quests';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { InventoryService } from '../inventory/InventoryService';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { worldDepthForY } from '../world/WorldDepth';
import {
  WILLOW_MOONFLOWER_ITEM_ID,
  WILLOW_MOONFLOWER_REQUIRED_QUANTITY,
  getWillowStoryPhase,
} from './WillowMoonflowersStory';

const COLLECTION_RADIUS = 132;
const LEGACY_THRESHOLD_GLIMMER_NAME = 'moonflower-field-threshold-glimmer';
const COLLECTION_FLAG_PREFIX = 'h1:willow-moonflower-collected:';
const INTERACTION_OWNER = 'h1:willow-moonflower-collectibles';

type CollectibleId = (typeof COLLECTIBLES)[number]['id'];

interface CollectibleMoonflower {
  id: CollectibleId;
  container: Phaser.GameObjects.Container;
  x: number;
  y: number;
}

interface GladeCollectionState {
  scene: Phaser.Scene;
  flowers: CollectibleMoonflower[];
  signature: string;
}

function collectionFlag(id: CollectibleId): string {
  return `${COLLECTION_FLAG_PREFIX}${id}`;
}

export class WillowMoonflowerGladeWorldManager {
  private readonly saveService = getBrowserSaveService();
  private readonly inventory = new InventoryService(this.saveService);
  private readonly quests = getBrowserQuestEngine();
  private state: GladeCollectionState | null = null;

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
      this.destroyState();
    });
  }

  private update(): void {
    const scene = this.game.scene.getScene('MoonflowerGladeScene');
    if (!scene?.scene.isActive()) {
      this.destroyState();
      return;
    }

    const state = this.ensureState(scene);
    this.removeLegacyThresholdGlimmer(scene);
    this.syncFlowers(state);
  }

  private ensureState(scene: Phaser.Scene): GladeCollectionState {
    if (this.state?.scene === scene) {
      return this.state;
    }

    this.destroyState();
    this.state = {
      scene,
      flowers: [],
      signature: '',
    };
    this.syncFlowers(this.state, true);
    return this.state;
  }

  private getCollectedIds(): Set<CollectibleId> {
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const collected = new Set<CollectibleId>();
    for (const collectible of COLLECTIBLES) {
      if (save.world.flags[collectionFlag(collectible.id)] === true) {
        collected.add(collectible.id);
      }
    }

    // Compatibility for saves created by the first H1.5a preview, which tracked quantity but not
    // physical flower identity. Preserve enough inferred identities to match the saved quantity,
    // while explicit identity flags remain authoritative for all newly collected flowers.
    const owned = Math.min(
      WILLOW_MOONFLOWER_REQUIRED_QUANTITY,
      this.inventory.getQuantity(WILLOW_MOONFLOWER_ITEM_ID),
    );
    if (collected.size < owned) {
      for (const collectible of COLLECTIBLES) {
        if (collected.size >= owned) {
          break;
        }
        collected.add(collectible.id);
      }
    }

    return collected;
  }

  private markCollected(id: CollectibleId): void {
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    this.saveService.save({
      ...save,
      world: {
        ...save.world,
        flags: {
          ...save.world.flags,
          [collectionFlag(id)]: true,
        },
      },
    });
  }

  private syncFlowers(state: GladeCollectionState, force = false): void {
    const progress = this.quests.getProgress(WILLOW_MOONFLOWERS_QUEST_ID);
    const collected = this.getCollectedIds();
    const owned = Math.min(
      WILLOW_MOONFLOWER_REQUIRED_QUANTITY,
      this.inventory.getQuantity(WILLOW_MOONFLOWER_ITEM_ID),
    );
    const signature = `${progress.status}:${owned}:${[...collected].sort().join(',')}`;
    if (!force && signature === state.signature) {
      return;
    }
    state.signature = signature;

    for (const flower of state.flowers) {
      flower.container.destroy(true);
    }
    state.flowers.length = 0;

    if (progress.status !== 'completed' && owned < WILLOW_MOONFLOWER_REQUIRED_QUANTITY) {
      for (const collectible of COLLECTIBLES) {
        if (!collected.has(collectible.id)) {
          state.flowers.push(
            this.createCollectible(state.scene, collectible.id, collectible.x, collectible.y),
          );
        }
      }
    }

    this.syncInteractions(state);
  }

  private createCollectible(
    scene: Phaser.Scene,
    id: CollectibleId,
    x: number,
    y: number,
  ): CollectibleMoonflower {
    // The plant stays in the scene. Only this small glowing crescent belongs to the pickup.
    const glow = scene.add.graphics();
    for (const [radius, opacity] of [
      [28, 0.12],
      [22, 0.22],
      [17, 0.38],
    ] as const) {
      glow.fillStyle(0xfff4ac, opacity).fillCircle(0, 0, radius);
    }
    const seed = scene.add.graphics();
    const crescent = (radius: number, colour: number) => {
      seed.fillStyle(colour);
      seed.beginPath();
      seed.arc(0, 0, radius, Math.PI * 0.32, Math.PI * 1.68);
      // Close the lit rim with a concave inner edge and a transparent centre.
      for (let i = 0; i <= 32; i++) {
        const a = Math.PI * (1.5 - i / 32);
        seed.lineTo(radius * (0.536 + 0.66 * Math.cos(a)), radius * 0.844 * Math.sin(a));
      }
      seed.closePath();
      seed.fillPath();
    };
    crescent(16, 0x663a78);
    crescent(14, 0xffbc42);
    crescent(12, 0xfffee1);
    seed.setAngle(-28);
    const glint = scene.add.star(9, -5, 4, 2, 6, 0xffffff).setStrokeStyle(1, 0xffcf56);
    const container = scene.add
      .container(x, y, [glow, seed, glint])
      .setName(`willow-moonflower:${id}`)
      .setDepth(worldDepthForY(y + 61, 0.3));
    for (const part of [glow, seed, glint]) {
      part.x += 23;
      part.y += 28;
    }
    if (!isReducedMotionEnabled()) {
      const pulse = scene.tweens.add({
        targets: [glow, glint],
        scale: { from: 0.86, to: 1.18 },
        alpha: { from: 0.65, to: 1 },
        duration: 920,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
      container.once(Phaser.GameObjects.Events.DESTROY, () => pulse.stop());
    }

    return { id, container, x, y };
  }

  private syncInteractions(state: GladeCollectionState): void {
    const targets = state.flowers.map((flower) => ({
      id: `interaction:willow-moonflower:${flower.id}`,
      label: 'Moonflower seed',
      actionLabel: 'Pick up',
      actionKind: 'pick-up' as const,
      position: { x: flower.x, y: flower.y },
      interactionRadius: COLLECTION_RADIUS,
      priority: 15,
      directArea: {
        width: COLLECTION_RADIUS * 1.6,
        height: COLLECTION_RADIUS * 1.6,
        name: `willow-moonflower-direct:${flower.id}`,
      },
      result: {
        type: 'callback' as const,
        activate: () => this.collectFlower(state, flower.id),
      },
    }));

    getSceneInteractionRegistry(state.scene).replaceOwnerTargets(INTERACTION_OWNER, targets);
  }

  private collectFlower(state: GladeCollectionState, id: CollectibleId): void {
    if (this.state !== state || !state.scene.scene.isActive()) {
      return;
    }

    const index = state.flowers.findIndex((flower) => flower.id === id);
    if (index < 0 || this.getCollectedIds().has(id)) {
      return;
    }

    const [flower] = state.flowers.splice(index, 1);
    flower.container.destroy(true);
    this.markCollected(flower.id);
    const quantity = this.inventory.addItem(WILLOW_MOONFLOWER_ITEM_ID, 1, {
      suppressRewardFeedback: true,
    });
    state.scene.cameras.main.flash(140, 220, 245, 255, false);

    const progress = this.quests.getProgress(WILLOW_MOONFLOWERS_QUEST_ID);
    const phase = getWillowStoryPhase(progress);
    const feedback = getWorldFeedbackPresenter(state.scene);
    if (quantity >= WILLOW_MOONFLOWER_REQUIRED_QUANTITY) {
      const hint =
        phase === 'collecting' || phase === 'return-to-willow' || phase === 'resolving'
          ? 'You have all three Moonflower seeds. Take them to Willow in Sunbeam Village.'
          : 'You have all three Moonflower seeds. Someone in Sunbeam Village might want these.';
      feedback.showGuidance(`Moonflower seed collected! 3 / 3\n${hint}`, 5200);
    } else {
      feedback.showGuidance(
        `Moonflower seed collected! ${quantity} / ${WILLOW_MOONFLOWER_REQUIRED_QUANTITY}`,
        2600,
      );
    }

    this.syncFlowers(state, true);
  }

  private removeLegacyThresholdGlimmer(scene: Phaser.Scene): void {
    scene.children.getByName(LEGACY_THRESHOLD_GLIMMER_NAME)?.destroy();
  }

  private destroyState(): void {
    if (!this.state) {
      return;
    }
    getSceneInteractionRegistry(this.state.scene).clearOwner(INTERACTION_OWNER);
    for (const flower of this.state.flowers) {
      flower.container.destroy(true);
    }
    this.state.flowers.length = 0;
    this.state = null;
  }
}

let manager: WillowMoonflowerGladeWorldManager | null = null;

export function getWillowMoonflowerGladeWorldManager(
  game: Phaser.Game,
): WillowMoonflowerGladeWorldManager {
  manager ??= new WillowMoonflowerGladeWorldManager(game);
  return manager;
}
