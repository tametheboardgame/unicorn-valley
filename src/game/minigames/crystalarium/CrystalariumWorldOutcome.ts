import {
  CRYSTALARIUM_OPENING_DISCOVERY_ID,
  ECHO_CRYSTAL_SONG_QUEST_ID,
} from '../../../content/r6CrystalBrookDepthContent';
import { DiscoveryService } from '../../discovery/DiscoveryService';
import { type GameEventMap, type TypedEventBus, gameEventBus } from '../../events/GameEventBus';
import { runMiniGameAdventureEffect } from '../MiniGameOutcomeGateway';
import type { MiniGameSession } from '../MiniGameSession';
import { getQuestStepId, type QuestEngine } from '../../quests/QuestEngine';
import type { SaveService } from '../../save/SaveService';
import { isGrottoOpeningSession } from './CrystalariumFullPersistence';
import { getGrottoGateAccess } from './CrystalariumGrottoGate';
/** A saved adventure offering wakes the Grotto song once Echo has shown the instrument. */
export function completeCrystalariumOpening(
  session: MiniGameSession | null,
  saveService: SaveService,
  quests: QuestEngine,
  events: TypedEventBus<GameEventMap> = gameEventBus,
): boolean {
  const save = saveService.load();
  if (
    !session ||
    !isGrottoOpeningSession(session) ||
    (save?.activities.crystalarium?.completed ?? 0) < 1 ||
    getGrottoGateAccess(save).unlocked
  ) {
    return false;
  }

  const step = quests.getProgress(ECHO_CRYSTAL_SONG_QUEST_ID);
  if (
    step.status !== 'active' ||
    step.currentStepId !== getQuestStepId(ECHO_CRYSTAL_SONG_QUEST_ID, 1)
  ) {
    return false;
  }

  runMiniGameAdventureEffect(session, 'quest', () => {
    // Discovery events advance step 1; step 2 sets the established resonance/open flag.
    // The subsequent three-note sequence (indices 3-10) remains unchanged.
    new DiscoveryService(saveService, events).unlockDiscovery(CRYSTALARIUM_OPENING_DISCOVERY_ID);
  });
  return getGrottoGateAccess(saveService.load()).unlocked;
}
