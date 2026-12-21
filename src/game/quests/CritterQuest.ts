import type { Critter } from '../../content/valleyCritters';
import type { DiscoveryService } from '../discovery/DiscoveryService';
import type { QuestProgress } from '../save/saveSchema';
import { getQuestStepId, type QuestEngine } from './QuestEngine';

export function critterStage(critter: Critter, progress?: QuestProgress) {
  if (!progress || progress.status === 'not-started') return 'unseen';
  if (progress.status === 'completed') return 'home';
  return progress.currentStepId === getQuestStepId(critter.quest, 1) ? 'following' : 'searching';
}

/** Each rescue owns its own quest. A later rescue cannot reset an earlier one. */
export class CritterQuest {
  public constructor(
    private readonly critter: Critter,
    private readonly quests: QuestEngine,
    private readonly discoveries: DiscoveryService,
  ) {}

  public stage() {
    return critterStage(this.critter, this.quests.getProgress(this.critter.quest));
  }

  public visit(place: 'spot' | 'den') {
    // The player may meet a critter before noticing the empty den. Reopening
    // an active step also repairs an interrupted discovery write.
    const before = critterStage(this.critter, this.quests.startQuest(this.critter.quest));
    if (place === 'spot' && before === 'searching') {
      this.discoveries.unlockDiscovery(this.critter.found, undefined, {
        suppressRewardFeedback: true,
      });
    } else if (place === 'den' && before === 'following') {
      this.discoveries.unlockDiscovery(this.critter.home, undefined, {
        suppressRewardFeedback: true,
      });
    }
    return this.stage();
  }
}
