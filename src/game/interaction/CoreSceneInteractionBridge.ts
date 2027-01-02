import Phaser from 'phaser';
import { MARIGOLD_CHARACTER_ID } from '../../content/r4PicnicEvent';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { createPipInteraction } from '../intro/PipIntro';
import { launchMiniGame } from '../minigames/MiniGameLauncher';
import { RainbowMeadowScene } from '../scenes/RainbowMeadowScene';
import { getBrowserSaveService } from '../save/browserSaveService';
import { startMarigoldConversation, startNovaConversation } from '../story/WorldStoryConversations';
import { CoreNpcPresenceService, NOVA_CHARACTER_ID } from '../world/CoreNpcPresenceService';
import { RAINBOW_MEADOW_LAYOUT, RAINBOW_MEADOW_MAP } from '../world/RainbowMeadowMap';
import { setSunbeamVillagePlayerSpawn, SUNBEAM_VILLAGE_MAP } from '../world/SunbeamVillageMap';
import type { InteractionActionKind, InteractionTarget } from './InteractionTarget';
import { MOONFLOWER_GLADE_INTERACTIONS } from './MoonflowerGladeInteractions';
import { getSceneInteractionRegistry } from './SceneInteractionRegistry';

const OWNER_KEY = 'wp19d-core-scene-interactions';

type LegacyActivator = (target: InteractionTarget) => void;

type CoreSceneRuntime = Phaser.Scene & {
  interactionPrompt?: { destroy(): void } | null;
  activeInteraction?: InteractionTarget | null;
  hasFirstDiscovery?: boolean;
  createFirstSparkleInteraction?: () => InteractionTarget | null;
};

type ScenePrototype = {
  activateInteraction?: LegacyActivator;
};

let patched = false;
let meadowActivate: LegacyActivator | null = null;

function requiredPoint(
  points: readonly {
    id: string;
    approach?: { x: number; y: number };
    position: { x: number; y: number };
  }[],
  id: string,
  useApproach: boolean,
): { x: number; y: number } {
  const point = points.find((candidate) => candidate.id === id);
  if (!point) {
    throw new Error(`WP19D core interaction references missing map point: ${id}`);
  }
  return useApproach && point.approach ? point.approach : point.position;
}

function callbackTarget(
  target: InteractionTarget,
  actionKind: InteractionActionKind,
  activate: () => void,
): InteractionTarget {
  const activationMode = target.activationMode ?? 'explicit';
  if (target.result.type === 'dialogue' || target.result.type === 'callback') {
    return { ...target, actionKind, activationMode };
  }
  return {
    ...target,
    actionKind,
    activationMode,
    result: { type: 'callback', activate },
  };
}

function captureAndDisable(prototype: ScenePrototype, sceneName: string): LegacyActivator {
  const original = prototype.activateInteraction;
  if (typeof original !== 'function') {
    throw new Error(`WP19D could not capture ${sceneName}.activateInteraction`);
  }
  prototype.activateInteraction = () => undefined;
  return original;
}

/**
 * Rainbow Meadow still predates the shared registry. Capture its legacy activator once while its
 * migration is completed elsewhere. Moonflower Glade and Sunbeam Village are registry-owned.
 */
export function patchCoreSceneInteractionHandlers(): void {
  if (patched) {
    return;
  }

  meadowActivate = captureAndDisable(
    RainbowMeadowScene.prototype as unknown as ScenePrototype,
    'RainbowMeadowScene',
  );
  patched = true;
}

function meadowTargets(scene: Phaser.Scene): InteractionTarget[] {
  if (!meadowActivate) {
    return [];
  }

  const presence = new CoreNpcPresenceService(getBrowserSaveService());
  const entrance = (id: string) => requiredPoint(RAINBOW_MEADOW_MAP.entrances, id, true);
  const feature = (id: string) => requiredPoint(RAINBOW_MEADOW_MAP.hubFeatures, id, true);
  const villageTarget: InteractionTarget = {
    id: 'interaction:meadow-village-gate',
    label: 'Sunbeam Village',
    actionLabel: 'Go to village',
    position: entrance('sunbeam-village'),
    interactionRadius: 170,
    priority: 20,
    result: { type: 'scene-transition', sceneKey: 'SunbeamVillageScene' },
  };

  return [
    callbackTarget(villageTarget, 'enter', () => meadowActivate?.call(scene, villageTarget)),
    {
      id: 'interaction:meadow-marigold-picnic',
      label: 'Marigold',
      actionLabel: 'Talk',
      actionKind: 'talk',
      activationMode: 'explicit',
      position: RAINBOW_MEADOW_LAYOUT.picnicHill.marigold,
      interactionRadius: 155,
      priority: 30,
      visible: () => presence.resolve(MARIGOLD_CHARACTER_ID)?.area === 'picnic-hill',
      result: { type: 'callback', activate: () => startMarigoldConversation(scene) },
    },
    {
      id: 'interaction:meadow-nova-picnic',
      label: 'Nova',
      actionLabel: 'Talk',
      actionKind: 'talk',
      activationMode: 'explicit',
      position: RAINBOW_MEADOW_LAYOUT.picnicHill.nova,
      interactionRadius: 155,
      priority: 35,
      visible: () => presence.resolve(NOVA_CHARACTER_ID)?.area === 'picnic-hill',
      result: { type: 'callback', activate: () => startNovaConversation(scene) },
    },
    {
      id: 'interaction:rainbow-disc',
      label: 'Rainbow Disc',
      actionLabel: 'Join the game',
      actionKind: 'start',
      activationMode: 'explicit',
      position: RAINBOW_MEADOW_LAYOUT.rainbowDisc.approach,
      approachPosition: RAINBOW_MEADOW_LAYOUT.rainbowDisc.approach,
      interactionRadius: 230,
      priority: 28,
      result: {
        type: 'callback',
        activate: () =>
          void launchMiniGame(scene, {
            gameId: 'rainbow-disc',
            source: 'world',
            variantId: 'match',
            worldContext: { interactionId: 'interaction:rainbow-disc' },
          }),
      },
    },
    {
      id: 'interaction:rainbow-disc-practice',
      label: 'Rainbow Disc Practice',
      actionLabel: 'Practice throws',
      actionKind: 'start',
      activationMode: 'explicit',
      position: RAINBOW_MEADOW_LAYOUT.rainbowDisc.practice.approach,
      approachPosition: RAINBOW_MEADOW_LAYOUT.rainbowDisc.practice.approach,
      interactionRadius: 210,
      priority: 27,
      result: {
        type: 'callback',
        activate: () =>
          void launchMiniGame(scene, {
            gameId: 'rainbow-disc',
            source: 'world',
            variantId: 'practice',
            worldContext: { interactionId: 'interaction:rainbow-disc-practice' },
          }),
      },
    },
    {
      id: 'interaction:meadow-race-entrance',
      label: 'Rainbow Run Race Hub',
      actionLabel: 'Enter Race Hub',
      actionKind: 'enter',
      activationMode: 'explicit',
      position: feature('rainbow-run-entrance'),
      interactionRadius: 175,
      priority: 25,
      result: {
        type: 'callback',
        activate: () => scene.scene.start('RainbowRunEntryScene'),
      },
    },
  ];
}

function moonflowerTargets(scene: CoreSceneRuntime): InteractionTarget[] {
  const targets: InteractionTarget[] = MOONFLOWER_GLADE_INTERACTIONS.map((target) => {
    const activationMode = target.activationMode ?? ('explicit' as const);
    if (target.id !== 'interaction:sunbeam-village-gate') {
      return { ...target, activationMode };
    }

    return {
      ...target,
      activationMode,
      result: {
        type: 'callback',
        activate: () => {
          setSunbeamVillagePlayerSpawn(
            requiredPoint(SUNBEAM_VILLAGE_MAP.entrances, 'moonflower-glade', true),
          );
          scene.scene.start('SunbeamVillageScene');
        },
      },
    };
  });

  const sparkle = scene.createFirstSparkleInteraction?.();
  if (sparkle) {
    targets.push({
      ...sparkle,
      activationMode: 'explicit',
      result:
        sparkle.result.type === 'callback'
          ? {
              type: 'callback',
              activate: () => {
                sparkle.result.type === 'callback' && sparkle.result.activate();
                getSceneInteractionRegistry(scene).replaceOwnerTargets(
                  OWNER_KEY,
                  moonflowerTargets(scene),
                );
              },
            }
          : sparkle.result,
    });
  }

  const pip = createPipInteraction(Boolean(scene.hasFirstDiscovery), (message) =>
    getWorldConversationPresenter().startShort(scene, 'character:pip', 'Pip', message),
  );
  targets.push(pip);
  return targets;
}

export class CoreSceneInteractionBridge {
  private readonly activeScenes = new Map<string, Phaser.Scene>();

  public constructor(private readonly game: Phaser.Game) {
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
    this.game.events.once(Phaser.Core.Events.DESTROY, () => {
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.update, this);
      for (const scene of this.activeScenes.values()) {
        getSceneInteractionRegistry(scene).clearOwner(OWNER_KEY);
      }
      this.activeScenes.clear();
    });
  }

  private update(): void {
    this.syncScene('MoonflowerGladeScene', moonflowerTargets);
    this.syncScene('RainbowMeadowScene', meadowTargets);
  }

  private syncScene(
    sceneKey: string,
    createTargets: (scene: CoreSceneRuntime) => InteractionTarget[],
  ): void {
    const scene = this.game.scene.getScene(sceneKey) as CoreSceneRuntime | null;
    if (!scene?.scene.isActive()) {
      const previous = this.activeScenes.get(sceneKey);
      if (previous) {
        getSceneInteractionRegistry(previous).clearOwner(OWNER_KEY);
        this.activeScenes.delete(sceneKey);
      }
      return;
    }

    const previous = this.activeScenes.get(sceneKey);
    if (previous === scene) {
      return;
    }

    if (previous) {
      getSceneInteractionRegistry(previous).clearOwner(OWNER_KEY);
    }
    this.activeScenes.set(sceneKey, scene);
    this.disableLegacyPresentationOnce(scene);
    getSceneInteractionRegistry(scene).replaceOwnerTargets(OWNER_KEY, createTargets(scene));
  }

  private disableLegacyPresentationOnce(scene: CoreSceneRuntime): void {
    // Rainbow Meadow is the only remaining core scene with a scene-local prompt. Retire that prompt
    // once per scene instance until its own source migration is completed.
    if (scene.scene.key !== 'RainbowMeadowScene') {
      return;
    }
    scene.interactionPrompt?.destroy();
    scene.interactionPrompt = null;
    scene.activeInteraction = null;
  }
}

let browserCoreSceneInteractionBridge: CoreSceneInteractionBridge | null = null;

export function getCoreSceneInteractionBridge(game: Phaser.Game): CoreSceneInteractionBridge {
  browserCoreSceneInteractionBridge ??= new CoreSceneInteractionBridge(game);
  return browserCoreSceneInteractionBridge;
}
