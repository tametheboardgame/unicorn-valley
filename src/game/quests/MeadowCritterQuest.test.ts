import { expect, it } from 'vitest';
import { DOTTIE_FOUND, DOTTIE_HOME, DOTTIE_QUEST } from '../../content/meadowCritter';
import { DiscoveryService } from '../discovery/DiscoveryService';
import { type GameEventMap, TypedEventBus } from '../events/GameEventBus';
import { SaveService } from '../save/SaveService';
import { buildWonderbookGoalEntries } from '../wonderbook/WonderbookProgressModel';
import { MeadowCritterQuest } from './MeadowCritterQuest';
import { QuestEngine } from './QuestEngine';

for (const start of ['pond', 'den'] as const) {
  it('rescues Dottie once starting at the ' + start, () => {
    let data: string | null = null;
    const bus = new TypedEventBus<GameEventMap>();
    const saves = new SaveService(
      {
        read: () => data,
        write: (v) => {
          data = v;
        },
        remove: () => {
          data = null;
        },
      },
      bus,
    );
    saves.save(saves.createNewGame());
    const engine = new QuestEngine(saves, bus);
    const discoveries = new DiscoveryService(saves, bus);
    const quest = new MeadowCritterQuest(engine, discoveries);
    const goal = () =>
      buildWonderbookGoalEntries(saves.load()!, { knownFriends: 0, totalFriends: 1 }).find(
        (g) => g.id === 'goal:dottie-home',
      );
    let total = 0;
    bus.on('QUEST_COMPLETED', ({ questId }) => {
      if (questId === DOTTIE_QUEST) total++;
    });
    expect(goal()).toBeUndefined();
    if (start === 'den') {
      expect(quest.visit('den')).toBe('searching');
      expect(goal()?.hint).toContain('Rainbow Pond');
    }
    expect(quest.visit('pond')).toBe('following');
    expect(quest.visit('pond')).toBe('following');
    expect(goal()?.hint).toContain('spotted roof');
    expect(quest.visit('den')).toBe('home');
    expect(quest.visit('den')).toBe('home');
    expect(total).toBe(1);
    expect(goal()?.complete).toBe(true);
    const ids = saves.load()!.collections.discoveryIds;
    expect(ids.filter((id) => [DOTTIE_FOUND, DOTTIE_HOME].some((d) => id === d))).toEqual([
      DOTTIE_FOUND,
      DOTTIE_HOME,
    ]);
    engine.destroy();
  });
}
