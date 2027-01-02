import { bindAmbientMotion, butterflyMotionPose } from './AmbientWorldMotion';
import { gladeArt, answerInLights } from './GladeArt';
import Phaser from 'phaser';
import { moonflowerArt } from './MoonflowerArt';
import { varieties } from './MoonflowerCycle';
import { WILLOW_GARDEN_PLANTED_FLAG } from '../../content/r2Quests';
import type { SecretDiscoveryDefinition } from '../../content/r4Secrets';
import {
  JUNIPER_BUTTERFLY_TRAIL_FLAG,
  PIP_HOLLOW_TREE_QUEST_ID,
  R6_GLADE_HOME_SECRET_DEFINITIONS,
} from '../../content/r6GladeHomeContent';
import { SecretDiscoveryService } from '../discovery/SecretDiscoveryService';
import type { InteractionActionKind, InteractionTarget } from '../interaction/InteractionTarget';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { getBrowserSaveService } from '../save/browserSaveService';
import { HollowTreeStoryService } from '../story/HollowTreeStoryService';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { MOONFLOWER_GLADE_MAP } from './MoonflowerGladeMap';
import { worldDepthForY } from './WorldDepth';

interface FixedGladeInteractionDefinition {
  id: string;
  label: string;
  actionLabel: string;
  actionKind: InteractionActionKind;
  position: { x: number; y: number };
  radius: number;
  worldAffordance: boolean;
}

interface InteractionRuntime {
  id: string;
  label: string;
  actionLabel: string;
  actionKind: InteractionActionKind;
  position: { x: number; y: number };
  radius: number;
  worldAffordance: boolean;
  container: Phaser.GameObjects.Container;
  activate: () => void;
}

interface GladeDepthState {
  scene: Phaser.Scene;
  fixed: InteractionRuntime[];
  secrets: Map<string, InteractionRuntime>;
  persistentVisuals: Phaser.GameObjects.Container | null;
  nookDoorwayVisuals: Phaser.GameObjects.Image | null;
  outdoorDisplayVisuals: Phaser.GameObjects.Container | null;
  persistentSignature: string;
}

const REGISTRY_OWNER = 'glade-depth';
const FIXED_INTERACTIONS: readonly FixedGladeInteractionDefinition[] = [
  {
    id: 'hollow-tree',
    label: 'Hollow Tree',
    actionLabel: 'Peek',
    actionKind: 'inspect',
    position: { x: 2140, y: 710 },
    radius: 170,
    worldAffordance: false,
  },
  {
    id: 'moonflower-bridge',
    label: 'Moonflower Bridge',
    actionLabel: 'Listen',
    actionKind: 'interact',
    position: { x: 1400, y: 900 },
    radius: 145,
    worldAffordance: true,
  },
  {
    id: 'stream-bank',
    label: 'Sparkling stream',
    actionLabel: 'Splash',
    actionKind: 'interact',
    position: { x: 1240, y: 1180 },
    radius: 135,
    worldAffordance: true,
  },
  {
    id: 'garden-corner',
    label: 'Garden corner',
    actionLabel: 'Look closely',
    actionKind: 'inspect',
    position: { x: 1080, y: 540 },
    radius: 100,
    worldAffordance: true,
  },
  {
    id: 'home-fireflies',
    label: 'Little home fireflies',
    actionLabel: 'Watch',
    actionKind: 'inspect',
    position: { x: 2320, y: 1480 },
    radius: 145,
    worldAffordance: true,
  },
];

const OUTDOOR_DISPLAY_ITEMS = [
  ['item:rainbow-run-finisher-ribbon', 'ribbon'],
  ['item:crystal-cascade-finisher-ribbon', 'medal'],
  ['item:pebble-curiosity-display', 'gear'],
  ['item:brook-prism-mobile', 'prism'],
  ['item:hollow-tree-star-jar', 'star-jar'],
  ['item:butterfly-window-charm', 'butterfly'],
] as const;

export class GladeDepthWorldManager {
  private readonly saveService = getBrowserSaveService();
  private readonly story = new HollowTreeStoryService(this.saveService, getBrowserQuestEngine());
  private readonly secrets = new SecretDiscoveryService(this.saveService);
  private state: GladeDepthState | null = null;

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
    this.syncSecrets(state);
    this.syncPersistentVisuals(state);
  }

  private ensureState(scene: Phaser.Scene): GladeDepthState {
    if (this.state?.scene === scene) {
      return this.state;
    }

    this.destroyState();
    const state: GladeDepthState = {
      scene,
      fixed: [],
      secrets: new Map(),
      persistentVisuals: null,
      nookDoorwayVisuals: null,
      outdoorDisplayVisuals: null,
      persistentSignature: '',
    };
    state.fixed = FIXED_INTERACTIONS.map((definition) =>
      this.createFixedRuntime(state, definition),
    );
    this.state = state;
    this.syncSecrets(state);
    this.publishTargets(state);
    return state;
  }

  private createFixedRuntime(
    state: GladeDepthState,
    definition: FixedGladeInteractionDefinition,
  ): InteractionRuntime {
    // Interaction presentation is shared. This invisible anchor keeps runtime ownership and
    // visibility semantics without drawing the old house/tree/bridge/etc emoji marker layer.
    const container = state.scene.add
      .container(definition.position.x, definition.position.y)
      .setName(`glade-depth:${definition.id}`)
      .setVisible(false);
    const activate = () => this.activateFixed(state, definition);
    return {
      id: definition.id,
      label: definition.label,
      actionLabel: definition.actionLabel,
      actionKind: definition.actionKind,
      position: definition.position,
      radius: definition.radius,
      worldAffordance: definition.worldAffordance,
      container,
      activate,
    };
  }

  private activateFixed(state: GladeDepthState, definition: FixedGladeInteractionDefinition): void {
    if (definition.id === 'hollow-tree') {
      const result = this.story.inspectTree();
      if (result.state === 'enter-nook' || result.state === 'complete') {
        state.scene.scene.start('HollowTreeNookScene');
        return;
      }
      answerInLights(state.scene, [
        [2169, 590],
        [2199, 551],
        [2229, 590],
      ]);
      this.showFeedback(state, result.message);
      return;
    }

    if (definition.id === 'moonflower-bridge') {
      // Three inlays on the back rail answer in the rhythm of the Nook chimes.
      answerInLights(state.scene, [
        [1342, 762],
        [1398, 762],
        [1454, 762],
      ]);
      if (this.story.listenAtBridge()) {
        this.showFeedback(
          state,
          'The bridge answered and opened the Hollow Tree. Return to the tree and choose Enter Nook.',
        );
      } else {
        this.showFeedback(
          state,
          'A flat pebble skitters across the stream: one, two, three tiny skips. The bridge gives a soft wooden knock back.',
          definition.position,
        );
      }
      return;
    }

    if (definition.id === 'stream-bank') {
      answerInLights(
        state.scene,
        [
          [1345, 1197],
          [1380, 1180],
          [1413, 1155],
        ],
        true,
      );
      this.showFeedback(
        state,
        'Splash! Rings of pale blue light spread across the stream and a pair of silver fish-shaped sparkles dart underneath.',
        definition.position,
      );
      return;
    }

    if (definition.id === 'garden-corner') {
      answerInLights(state.scene, [
        [1010, 530],
        [1070, 510],
        [1140, 542],
      ]);
      const save = this.saveService.load();
      this.showFeedback(
        state,
        save?.world.flags[WILLOW_GARDEN_PLANTED_FLAG]
          ? 'Willow’s Moonflowers are thriving. New buds have appeared between the older blooms, and Juniper has been counting visiting butterflies.'
          : 'The garden corner is ready for something to grow. Tiny shoots are already testing the warm soil.',
        definition.position,
      );
      return;
    }

    answerInLights(state.scene, [
      [2284, 1460],
      [2306, 1430],
      [2336, 1430],
      [2354, 1460],
      [2320, 1483],
    ]);
    this.showFeedback(
      state,
      'The little fireflies gather into a loose star, orbit your horn once, then drift back towards the Moonflower Field.',
      definition.position,
    );
  }

  private syncSecrets(state: GladeDepthState): void {
    const available = this.secrets.listAvailable(
      R6_GLADE_HOME_SECRET_DEFINITIONS,
      'MoonflowerGladeScene',
    );
    const wantedIds = new Set<string>(available.map(({ id }) => id));
    let changed = false;

    for (const [id, runtime] of state.secrets) {
      if (!wantedIds.has(id)) {
        runtime.container.destroy(true);
        state.secrets.delete(id);
        changed = true;
      }
    }

    for (const definition of available) {
      if (!state.secrets.has(definition.id)) {
        state.secrets.set(definition.id, this.createSecretRuntime(state, definition));
        changed = true;
      }
    }

    if (changed) {
      this.publishTargets(state);
    }
  }

  private createSecretRuntime(
    state: GladeDepthState,
    definition: SecretDiscoveryDefinition,
  ): InteractionRuntime {
    const container = state.scene.add
      .container(definition.position.x, definition.position.y)
      .setName(`glade-depth:secret:${definition.id}`)
      .setVisible(false);
    const activate = () => this.activateSecret(state, definition);
    return {
      id: definition.id,
      label: definition.label,
      actionLabel: definition.actionLabel,
      actionKind: 'inspect',
      position: definition.position,
      radius: definition.interactionRadius,
      worldAffordance: true,
      container,
      activate,
    };
  }

  private publishTargets(state: GladeDepthState): void {
    const runtimes = [...state.fixed, ...state.secrets.values()];
    const nookOpen = this.story.isNookOpen();
    const targets: InteractionTarget[] = runtimes.map((runtime) => ({
      id: `interaction:glade-depth:${runtime.id}`,
      label: runtime.label,
      actionLabel:
        runtime.id === 'hollow-tree'
          ? nookOpen
            ? 'Enter Nook'
            : 'Inspect the spirals'
          : runtime.actionLabel,
      actionKind: runtime.id === 'hollow-tree' && nookOpen ? 'enter' : runtime.actionKind,
      worldAffordance: runtime.worldAffordance,
      position: runtime.position,
      directArea:
        runtime.id === 'hollow-tree'
          ? { width: 212, height: 268, offsetX: 43, offsetY: -71 }
          : undefined,
      interactionRadius: runtime.radius,
      priority: 15,
      visible: () => runtime.container.active,
      result: { type: 'callback', activate: runtime.activate },
    }));
    getSceneInteractionRegistry(state.scene).replaceOwnerTargets(REGISTRY_OWNER, targets);
  }

  private activateSecret(state: GladeDepthState, definition: SecretDiscoveryDefinition): void {
    const result = this.secrets.discover(definition);
    if (result.status !== 'discovered') {
      return;
    }
    this.showFeedback(state, definition.feedback);
    answerInLights(state.scene, [[definition.position.x, definition.position.y]]);
    this.syncSecrets(state);
    this.syncPersistentVisuals(state, true);
  }

  private syncPersistentVisuals(state: GladeDepthState, force = false): void {
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const displayIcons = OUTDOOR_DISPLAY_ITEMS.filter(
      ([itemId]) => (save.inventory.itemQuantities[itemId] ?? 0) > 0,
    ).map(([, icon]) => icon);
    const signature = [
      save.world.flags[WILLOW_GARDEN_PLANTED_FLAG] === true ? 'garden' : '',
      this.story.isNookOpen() ? 'nook' : '',
      save.world.flags[JUNIPER_BUTTERFLY_TRAIL_FLAG] === true ? 'butterfly' : '',
      ...displayIcons,
    ].join('|');
    if (!force && signature === state.persistentSignature) {
      return;
    }
    state.persistentSignature = signature;
    state.persistentVisuals?.destroy(true);
    state.nookDoorwayVisuals?.destroy();
    state.outdoorDisplayVisuals?.destroy(true);
    state.persistentVisuals = null;
    state.nookDoorwayVisuals = null;
    state.outdoorDisplayVisuals = null;

    const objects: Phaser.GameObjects.GameObject[] = [];
    if (this.story.isNookOpen()) {
      state.nookDoorwayVisuals = gladeArt(
        state.scene,
        'door',
        2200,
        601,
        worldDepthForY(695, 0.25),
      ).setName('glade-depth:hollow-tree-open-doorway');
    }
    this.publishTargets(state);

    if (save.world.flags[WILLOW_GARDEN_PLANTED_FLAG] === true) {
      for (const [index, variety] of varieties.entries()) {
        const x = 819 + index * 71;
        const layers = moonflowerArt(state.scene, x, 34 + index, variety, 76);
        for (const layer of layers) layer.setPosition(x, 680);
        objects.push(...layers);
      }
    }

    if (save.world.flags[JUNIPER_BUTTERFLY_TRAIL_FLAG] === true) {
      for (const [index, point] of [
        { x: 1535, y: 900 },
        { x: 1420, y: 900 },
        { x: 1250, y: 1070 },
        { x: 1200, y: 1350 },
        { x: 1200, y: 1650 },
      ].entries()) {
        const butterfly = gladeArt(
          state.scene,
          index % 2 === 0 ? 'butterfly' : 'sparkle',
          point.x,
          point.y,
          8,
        )
          .setAlpha(0.8)
          .setScale(0.8);
        if (index % 2 === 0) {
          butterfly.setName('glade-depth:butterfly-' + index);
          bindAmbientMotion(
            state.scene,
            butterfly,
            { left: point.x - 55, right: point.x + 55, top: point.y - 45, bottom: point.y + 45 },
            (elapsed) => {
              const pose = butterflyMotionPose(elapsed, index);
              butterfly
                .setPosition(point.x + pose.x, point.y + pose.y)
                .setAngle(pose.angle)
                .setScale(0.8 * pose.wing, 0.8);
            },
            () => butterfly.setPosition(point.x, point.y).setAngle(0).setScale(0.8),
          );
        }
        objects.push(butterfly);
      }
    }

    if (displayIcons.length > 0) {
      const displayObjects = displayIcons.slice(0, 6).map((icon, index) => {
        const angle = (Math.PI * 2 * index) / Math.max(1, displayIcons.length);
        return gladeArt(state.scene, icon, Math.cos(angle) * 58, Math.sin(angle) * 34, 0);
      });
      state.outdoorDisplayVisuals = state.scene.add
        .container(850, 1082, displayObjects)
        .setName('glade-depth:outdoor-achievement-display')
        .setDepth(worldDepthForY(1135, 0.4));
    }

    state.persistentVisuals = state.scene.add.container(0, 0, objects).setDepth(12);
  }

  private showFeedback(
    state: GladeDepthState,
    message: string,
    anchor?: { x: number; y: number },
  ): void {
    const presenter = getWorldFeedbackPresenter(state.scene);
    if (anchor) presenter.showReaction(message, anchor);
    else presenter.showGuidance(message);
  }

  private destroyState(): void {
    if (!this.state) {
      return;
    }
    getSceneInteractionRegistry(this.state.scene).clearOwner(REGISTRY_OWNER);
    for (const runtime of this.state.fixed) {
      runtime.container.destroy(true);
    }
    for (const runtime of this.state.secrets.values()) {
      runtime.container.destroy(true);
    }
    this.state.persistentVisuals?.destroy(true);
    this.state.nookDoorwayVisuals?.destroy();
    this.state.outdoorDisplayVisuals?.destroy(true);
    this.state = null;
  }
}

let browserGladeDepthWorldManager: GladeDepthWorldManager | null = null;

export function getGladeDepthWorldManager(game: Phaser.Game): GladeDepthWorldManager {
  browserGladeDepthWorldManager ??= new GladeDepthWorldManager(game);
  return browserGladeDepthWorldManager;
}

export function getGladeDepthQuestId(): string {
  return PIP_HOLLOW_TREE_QUEST_ID;
}

export function getGladeDepthMapSize(): { width: number; height: number } {
  return { width: MOONFLOWER_GLADE_MAP.width, height: MOONFLOWER_GLADE_MAP.height };
}
