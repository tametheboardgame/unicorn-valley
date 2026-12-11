import {
  HOLLOW_TREE_BRIDGE_ECHO_DISCOVERY_ID,
  HOLLOW_TREE_HEART_DISCOVERY_ID,
  HOLLOW_TREE_MARKS_DISCOVERY_ID,
  HOLLOW_TREE_NOOK_DISCOVERY_ID,
  HOLLOW_TREE_NOOK_OPEN_FLAG,
  PIP_HOLLOW_TREE_QUEST_ID,
} from '../../content/r6GladeHomeContent';
import { HOLLOW_TREE_STAR_DISCOVERY_ID } from '../../content/r4Secrets';
import { DiscoveryService } from '../discovery/DiscoveryService';
import { type GameEventMap, type TypedEventBus, gameEventBus } from '../events/GameEventBus';
import { getQuestStepId, type QuestEngine } from '../quests/QuestEngine';
import type { SaveService } from '../save/SaveService';

export type HollowTreeInspectState = 'started' | 'listen-bridge' | 'enter-nook' | 'complete';

export interface HollowTreeInspectResult {
  state: HollowTreeInspectState;
  message: string;
}

const MOONFLOWER_SPARKLE_DISCOVERY_ID = 'discovery:moonflower-sparkle' as const;

export class HollowTreeStoryService {
  private readonly discoveries: DiscoveryService;

  public constructor(
    private readonly saveService: SaveService,
    private readonly quests: QuestEngine,
    events: TypedEventBus<GameEventMap> = gameEventBus,
  ) {
    this.discoveries = new DiscoveryService(saveService, events);
  }

  public inspectTree(): HollowTreeInspectResult {
    const foundLegacyStar = this.discoverLegacyHollowTreeStar();
    let progress = this.quests.getProgress(PIP_HOLLOW_TREE_QUEST_ID);
    if (progress.status === 'not-started') {
      this.quests.startQuest(PIP_HOLLOW_TREE_QUEST_ID);
      this.discoveries.unlockDiscovery(HOLLOW_TREE_MARKS_DISCOVERY_ID);
      return {
        state: 'started',
        message: 'The carved spirals look like ripples. Go to Moonflower Bridge and choose Listen.',
      };
    }

    progress = this.quests.getProgress(PIP_HOLLOW_TREE_QUEST_ID);
    if (progress.status === 'completed') {
      return {
        state: 'complete',
        message: foundLegacyStar
          ? 'A tiny golden star was tucked beneath one old root. The Hollow Tree Nook is still open beyond it, warm root-light glowing just inside. 🌟🌳'
          : 'The Hollow Tree Nook is still open. Warm root-light glows just inside. 🌳',
      };
    }

    if (progress.currentStepId === getQuestStepId(PIP_HOLLOW_TREE_QUEST_ID, 2)) {
      return {
        state: 'listen-bridge',
        message:
          'Go to Moonflower Bridge and choose Listen. The carved spirals are waiting for an echo.',
      };
    }

    if (progress.currentStepId === getQuestStepId(PIP_HOLLOW_TREE_QUEST_ID, 3)) {
      this.discoveries.unlockDiscovery(HOLLOW_TREE_NOOK_DISCOVERY_ID);
      return {
        state: 'enter-nook',
        message:
          'The bridge echo matches the spiral marks. A root shifts aside and reveals a tiny doorway into the Hollow Tree Nook. ✨',
      };
    }

    if (progress.currentStepId === getQuestStepId(PIP_HOLLOW_TREE_QUEST_ID, 5)) {
      return {
        state: 'enter-nook',
        message: 'The new little doorway is open. Something warm is glowing on a shelf inside.',
      };
    }

    return {
      state: this.isNookOpen() ? 'enter-nook' : 'listen-bridge',
      message: this.isNookOpen()
        ? 'The Hollow Tree Nook is open and softly glowing.'
        : 'The Hollow Tree is listening for the bridge echo.',
    };
  }

  public listenAtBridge(): boolean {
    const progress = this.quests.getProgress(PIP_HOLLOW_TREE_QUEST_ID);
    if (
      progress.status !== 'active' ||
      progress.currentStepId !== getQuestStepId(PIP_HOLLOW_TREE_QUEST_ID, 2)
    ) {
      return false;
    }

    this.discoveries.unlockDiscovery(HOLLOW_TREE_BRIDGE_ECHO_DISCOVERY_ID);
    if (
      this.quests.getProgress(PIP_HOLLOW_TREE_QUEST_ID).currentStepId ===
      getQuestStepId(PIP_HOLLOW_TREE_QUEST_ID, 3)
    ) {
      this.discoveries.unlockDiscovery(HOLLOW_TREE_NOOK_DISCOVERY_ID);
    }
    return this.isNookOpen();
  }

  public discoverHeartLight(): boolean {
    const progress = this.quests.getProgress(PIP_HOLLOW_TREE_QUEST_ID);
    if (
      progress.status !== 'active' ||
      progress.currentStepId !== getQuestStepId(PIP_HOLLOW_TREE_QUEST_ID, 5)
    ) {
      return false;
    }

    this.discoveries.unlockDiscovery(HOLLOW_TREE_HEART_DISCOVERY_ID);
    return true;
  }

  public isNookOpen(): boolean {
    const save = this.saveService.load();
    return save?.world.flags[HOLLOW_TREE_NOOK_OPEN_FLAG] === true;
  }

  private discoverLegacyHollowTreeStar(): boolean {
    const save = this.saveService.load() ?? this.saveService.createNewGame();
    const hasDiscovery = (discoveryId: string): boolean =>
      save.collections.discoveryIds.includes(discoveryId) ||
      save.world.uniqueDiscoveryIds.includes(discoveryId);

    if (
      !hasDiscovery(MOONFLOWER_SPARKLE_DISCOVERY_ID) ||
      hasDiscovery(HOLLOW_TREE_STAR_DISCOVERY_ID)
    ) {
      return false;
    }

    this.discoveries.unlockDiscovery(HOLLOW_TREE_STAR_DISCOVERY_ID);
    return true;
  }
}
