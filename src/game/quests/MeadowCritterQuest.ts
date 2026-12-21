import { DOTTIE_FOUND, DOTTIE_HOME, DOTTIE_QUEST } from '../../content/meadowCritter';
import type { DiscoveryService } from '../discovery/DiscoveryService';
import type { QuestProgress } from '../save/saveSchema';
import { getQuestStepId, type QuestEngine } from './QuestEngine';

export function dottieStage(progress?: QuestProgress) {
  if (!progress || progress.status === 'not-started') return 'unseen';
  if (progress.status === 'completed') return 'home';
  return progress.currentStepId === getQuestStepId(DOTTIE_QUEST, 1) ? 'following' : 'searching';
}

export const dottieHints = {
  searching: 'Look in the flowers to the right of Rainbow Pond.',
  following: 'Take Dottie left to the spotted roof near the butterflies.',
  home: 'Visit her near the butterflies for a happy hop!',
} as const;

/** Each rescue owns its own quest. A later rescue cannot reset an earlier one. */
export class MeadowCritterQuest {
  public constructor(
    private readonly quests: QuestEngine,
    private readonly discoveries: DiscoveryService,
  ) {}

  public stage() {
    return dottieStage(this.quests.getProgress(DOTTIE_QUEST));
  }

  public visit(place: 'pond' | 'den') {
    // The player may meet Dottie before noticing the empty den. Reopening
    // an active step also repairs an interrupted discovery write.
    const before = dottieStage(this.quests.startQuest(DOTTIE_QUEST));
    if (place === 'pond' && before === 'searching') {
      this.discoveries.unlockDiscovery(DOTTIE_FOUND, undefined, { suppressRewardFeedback: true });
    } else if (place === 'den' && before === 'following') {
      this.discoveries.unlockDiscovery(DOTTIE_HOME, undefined, { suppressRewardFeedback: true });
    }
    return this.stage();
  }
}
