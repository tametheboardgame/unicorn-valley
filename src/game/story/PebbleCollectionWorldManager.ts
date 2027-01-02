import Phaser from 'phaser';
import { villagePicture } from '../world/SunbeamStreet';
import { bindAmbientMotion, fountainWaterPose } from '../world/AmbientWorldMotion';
import { villageScenery } from '../world/VillageScenery';
import { SUNBEAM_VILLAGE_LAYOUT } from '../world/SunbeamVillageLayout';
import {
  PEBBLE_COLLECTION_QUEST_ID,
  PEBBLE_FOUNTAIN_REPAIRED_FLAG,
  PEBBLE_LEGACY_CURIOUS_PIECE_ITEM_ID,
  PEBBLE_MOON_GLASS_DISCOVERY_ID,
  PEBBLE_MOON_GLASS_WASHER_ITEM_ID,
  PEBBLE_RAINBOW_SPRING_DISCOVERY_ID,
  PEBBLE_RAINBOW_SPRING_ITEM_ID,
  PEBBLE_STAR_HEADED_SCREW_ITEM_ID,
  PEBBLE_STORY_SCREW_DISCOVERY_ID,
  R4_PEBBLE_SECRET_DEFINITIONS,
} from '../../content/r4PebbleStory';
import type { SecretDiscoveryDefinition } from '../../content/r4Secrets';
import { SecretDiscoveryService } from '../discovery/SecretDiscoveryService';
import { InventoryService } from '../inventory/InventoryService';
import { isJustGamesOpen } from '../minigames/MiniGameSession';
import type { InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';

const SUPPORTED_SCENES = [
  'MoonflowerGladeScene',
  'SunbeamVillageScene',
  'RainbowMeadowScene',
] as const;

const PEBBLE_WORLD_PRESENTATION_NAME = 'pebble-world-presentation';
const REGISTRY_OWNER = 'pebble-hidden-objects';
const LEGACY_DISCOVERY_ITEM_PAIRS = [
  [PEBBLE_MOON_GLASS_DISCOVERY_ID, PEBBLE_MOON_GLASS_WASHER_ITEM_ID],
  [PEBBLE_STORY_SCREW_DISCOVERY_ID, PEBBLE_STAR_HEADED_SCREW_ITEM_ID],
  [PEBBLE_RAINBOW_SPRING_DISCOVERY_ID, PEBBLE_RAINBOW_SPRING_ITEM_ID],
] as const;

interface CuriosityMarker {
  definition: SecretDiscoveryDefinition;
  container: Phaser.GameObjects.Container;
}

interface PebbleWorldState {
  scene: Phaser.Scene;
  markers: Map<string, CuriosityMarker>;
  fountainRepair: Phaser.GameObjects.Container | null;
}

export class PebbleCollectionWorldManager {
  private readonly saveService = getBrowserSaveService();
  private readonly secretService = new SecretDiscoveryService(this.saveService);
  private readonly inventory = new InventoryService(this.saveService);
  private state: PebbleWorldState | null = null;

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
  }

  private update(): void {
    if (!isJustGamesOpen(this.game.scene)) {
      this.migrateLegacyCuriousPieces();
    }
    const scene = this.findActiveScene();
    if (!scene) {
      this.clearState();
      return;
    }

    const state = this.ensureState(scene);
    this.refreshCuriosityMarkers(state);
    this.refreshVillagePresentation(state);
  }

  private findActiveScene(): Phaser.Scene | null {
    for (const sceneKey of SUPPORTED_SCENES) {
      const scene = this.game.scene.getScene(sceneKey);
      if (scene?.scene.isActive()) {
        return scene;
      }
    }
    return null;
  }

  private ensureState(scene: Phaser.Scene): PebbleWorldState {
    if (this.state?.scene === scene) {
      return this.state;
    }

    this.clearState();
    this.state = {
      scene,
      markers: new Map(),
      fountainRepair: null,
    };
    return this.state;
  }

  private migrateLegacyCuriousPieces(): void {
    const save = this.saveService.load();
    if (!save) {
      return;
    }

    const questIsActive = save.quests.byQuestId[PEBBLE_COLLECTION_QUEST_ID]?.status === 'active';
    const discovered = new Set([
      ...save.collections.discoveryIds,
      ...save.world.uniqueDiscoveryIds,
    ]);
    const missingSpecificItems = questIsActive
      ? LEGACY_DISCOVERY_ITEM_PAIRS.filter(
          ([discoveryId, itemId]) =>
            discovered.has(discoveryId) && (save.inventory.itemQuantities[itemId] ?? 0) === 0,
        )
      : [];
    const legacyQuantity = save.inventory.itemQuantities[PEBBLE_LEGACY_CURIOUS_PIECE_ITEM_ID] ?? 0;

    if (missingSpecificItems.length === 0 && legacyQuantity === 0) {
      return;
    }

    for (const [, itemId] of missingSpecificItems) {
      this.inventory.addItem(itemId, 1, { suppressRewardFeedback: true });
    }

    const migrated = this.saveService.load();
    if (
      !migrated ||
      (migrated.inventory.itemQuantities[PEBBLE_LEGACY_CURIOUS_PIECE_ITEM_ID] ?? 0) === 0
    ) {
      return;
    }

    const itemQuantities = { ...migrated.inventory.itemQuantities };
    delete itemQuantities[PEBBLE_LEGACY_CURIOUS_PIECE_ITEM_ID];
    this.saveService.save({
      ...migrated,
      inventory: {
        ...migrated.inventory,
        itemQuantities,
      },
    });
  }

  private refreshCuriosityMarkers(state: PebbleWorldState): void {
    const available = this.secretService.listAvailable(
      R4_PEBBLE_SECRET_DEFINITIONS,
      state.scene.scene.key,
    );
    const availableIds = new Set<string>(available.map(({ id }) => id));

    for (const [id, marker] of state.markers) {
      if (!availableIds.has(id) || !marker.container.active) {
        marker.container.destroy(true);
        state.markers.delete(id);
      }
    }

    for (const definition of available) {
      if (!state.markers.has(definition.id)) {
        state.markers.set(definition.id, this.createCuriosityMarker(state.scene, definition));
      }
    }

    this.publishTargets(state);
  }

  private createCuriosityMarker(
    scene: Phaser.Scene,
    definition: SecretDiscoveryDefinition,
  ): CuriosityMarker {
    const glow = scene.add.circle(0, 0, 28, 0xffec9c, 0.1).setStrokeStyle(2, 0xffffff, 0.18);
    const objectArt = this.createCuriosityObjectArt(scene, definition);
    const glint = scene.add
      .text(20, -20, '✦', {
        color: '#fff7c7',
        fontFamily: 'system-ui, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setAlpha(0.5);

    const container = scene.add
      .container(definition.position.x, definition.position.y, [glow, ...objectArt, glint])
      .setName(PEBBLE_WORLD_PRESENTATION_NAME)
      .setDepth(19);

    scene.tweens.add({
      targets: [glow, glint],
      alpha: 0.9,
      scale: 1.12,
      duration: 980,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    return { definition, container };
  }

  private createCuriosityObjectArt(
    scene: Phaser.Scene,
    definition: SecretDiscoveryDefinition,
  ): Phaser.GameObjects.GameObject[] {
    if (definition.discoveryId === PEBBLE_MOON_GLASS_DISCOVERY_ID) {
      const washer = scene.add.circle(0, 0, 16, 0xb9e8ed, 0.96).setStrokeStyle(3, 0xf4ffff, 0.95);
      const centre = scene.add.circle(0, 0, 7, 0x47666d, 0.94).setStrokeStyle(1, 0x82bdc7, 0.9);
      return [washer, centre];
    }

    if (definition.discoveryId === PEBBLE_STORY_SCREW_DISCOVERY_ID) {
      const shaft = scene.add.rectangle(0, 7, 7, 25, 0xc78d45, 1).setStrokeStyle(1, 0x73502a, 0.95);
      const head = scene.add
        .text(0, -9, '★', {
          color: '#e6b866',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '23px',
          fontStyle: 'bold',
          stroke: '#73502a',
          strokeThickness: 2,
        })
        .setOrigin(0.5);
      return [shaft, head];
    }

    const springColours = [0x7ed7e8, 0xd9a5e8, 0xf4d66f, 0x8ed39c] as const;
    return springColours.map((colour, index) =>
      scene.add.ellipse(0, -10 + index * 7, 28, 11, colour, 0.18).setStrokeStyle(3, colour, 0.98),
    );
  }

  private publishTargets(state: PebbleWorldState): void {
    const targets: InteractionTarget[] = [...state.markers.values()].map(
      ({ definition, container }) => ({
        id: `interaction:${definition.id}`,
        label: definition.label,
        actionLabel: definition.actionLabel,
        actionKind: 'pick-up',
        position: definition.position,
        interactionRadius: definition.interactionRadius,
        priority: 25,
        visible: () => container.active,
        directArea: {
          width: definition.interactionRadius * 1.4,
          height: definition.interactionRadius * 1.4,
        },
        result: {
          type: 'callback',
          activate: () => this.activateCuriosity(state, definition),
        },
      }),
    );
    getSceneInteractionRegistry(state.scene).replaceOwnerTargets(REGISTRY_OWNER, targets);
  }

  private activateCuriosity(
    state: PebbleWorldState | null,
    definition: SecretDiscoveryDefinition,
  ): void {
    if (!state?.scene.scene.isActive()) {
      return;
    }

    const result = this.secretService.discover(definition);
    if (result.status !== 'discovered') {
      return;
    }

    const marker = state.markers.get(definition.id);
    marker?.container.destroy(true);
    state.markers.delete(definition.id);
    this.publishTargets(state);
    getWorldFeedbackPresenter(state.scene).showReaction(
      definition.feedback,
      definition.position,
      3000,
    );
  }

  private refreshVillagePresentation(state: PebbleWorldState): void {
    if (state.scene.scene.key !== 'SunbeamVillageScene') {
      state.fountainRepair?.destroy(true);
      state.fountainRepair = null;
      return;
    }

    const repaired = this.saveService.load()?.world.flags[PEBBLE_FOUNTAIN_REPAIRED_FLAG] === true;
    if (repaired && !state.fountainRepair?.active) {
      state.fountainRepair = this.createFountainRepair(state.scene);
    } else if (!repaired && state.fountainRepair) {
      this.setBasinFrame(state.scene, 'fountain');
      state.fountainRepair.destroy(true);
      state.fountainRepair = null;
    }
  }

  private setBasinFrame(scene: Phaser.Scene, frame: 'flow' | 'fountain') {
    const basin = scene.children.getByName('sunbeam-fountain:basin');
    if (basin instanceof Phaser.GameObjects.Image) basin.setFrame(frame);
  }

  private createFountainRepair(scene: Phaser.Scene): Phaser.GameObjects.Container {
    // Let the same quest state own both the running water and the sun glints.
    // A repair during the visit should not require leaving the square.
    this.setBasinFrame(scene, 'flow');
    const { x, y } = SUNBEAM_VILLAGE_LAYOUT.fountain;
    const glints = [
      [-83, 5],
      [84, 8],
      [-46, 58],
      [53, 52],
    ].map(([u, v], i) => villagePicture(scene, 'glint', u, v).setScale(i % 2 ? 0.46 : 0.72));
    // The basin atlas already paints the water and jets. Animate only moving
    // highlights along those exact streams, retaining the same repaired artwork.
    const sprays = [-68, 68].flatMap((side, sideIndex) =>
      Array.from({ length: 3 }, (_, index) =>
        scene.add
          .ellipse(side, 0, 3, 10, 0xe5ffff, 0)
          .setName(`sunbeam-fountain:water:${sideIndex}:${index}`),
      ),
    );
    const ripples = [-70, 70].map((side, index) =>
      scene.add
        .ellipse(side, 13, 32, 12, 0xffffff, 0)
        .setStrokeStyle(1.8, 0xc9ffff, 0)
        .setName(`sunbeam-fountain:ripple:${index}`),
    );
    const group = villageScenery(scene, x, y, [...glints, ...sprays, ...ripples], 110)
      .setName(PEBBLE_WORLD_PRESENTATION_NAME)
      .setDepth(12);
    bindAmbientMotion(
      scene,
      group,
      { left: x - 135, right: x + 135, top: y - 160, bottom: y + 110 },
      (elapsed) => {
        sprays.forEach((spray, index) => {
          const pose = fountainWaterPose(elapsed, index);
          const side = index < 3 ? -1 : 1;
          spray.setPosition(side * (68 + pose.x), pose.y).setFillStyle(0xe5ffff, pose.alpha);
        });
        ripples.forEach((ripple, index) => {
          const pose = fountainWaterPose(elapsed, index + 4);
          ripple.setScale(pose.rippleScale).setStrokeStyle(1.8, 0xc9ffff, pose.rippleAlpha);
        });
      },
      () => {
        sprays.forEach((spray) => {
          spray.setFillStyle(0xe5ffff, 0);
        });
        ripples.forEach((ripple) => {
          ripple.setStrokeStyle(1.8, 0xc9ffff, 0);
        });
      },
    );
    return group;
  }

  private clearState(): void {
    if (!this.state) {
      return;
    }

    getSceneInteractionRegistry(this.state.scene).clearOwner(REGISTRY_OWNER);
    for (const marker of this.state.markers.values()) {
      marker.container.destroy(true);
    }
    this.state.fountainRepair?.destroy(true);
    this.state = null;
  }
}

let browserPebbleCollectionWorldManager: PebbleCollectionWorldManager | null = null;

export function getPebbleCollectionWorldManager(game: Phaser.Game): PebbleCollectionWorldManager {
  browserPebbleCollectionWorldManager ??= new PebbleCollectionWorldManager(game);
  return browserPebbleCollectionWorldManager;
}
