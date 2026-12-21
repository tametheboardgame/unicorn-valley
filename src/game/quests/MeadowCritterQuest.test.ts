import { expect, it } from 'vitest';
import {
  critters,
  crossingProgress,
  dottie,
  DOTTIE_FOUND,
  DOTTIE_HOME,
  DOTTIE_QUEST,
} from '../../content/valleyCritters';
import { DiscoveryService } from '../discovery/DiscoveryService';
import { type GameEventMap, TypedEventBus } from '../events/GameEventBus';
import { SaveService } from '../save/SaveService';
import { buildWonderbookGoalEntries } from '../wonderbook/WonderbookProgressModel';
import { CritterQuest } from './CritterQuest';
import { QuestEngine } from './QuestEngine';

function fixture() {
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
  return { saves, bus };
}
for (const start of ['spot', 'den'] as const) {
  it('rescues Dottie once starting at the ' + start, () => {
    const { saves, bus } = fixture();
    const engine = new QuestEngine(saves, bus);
    const discoveries = new DiscoveryService(saves, bus);
    const quest = new CritterQuest(dottie, engine, discoveries);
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
    expect(quest.visit('spot')).toBe('following');
    expect(quest.visit('spot')).toBe('following');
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

for (const first of critters) {
  for (const second of critters.filter((c) => c !== first)) {
    const last = critters.find((c) => c !== first && c !== second)!;
    it('keeps separate progress for ' + [first, second, last].map((c) => c.name).join(', '), () => {
      const { bus, saves } = fixture();
      const events: string[] = [];
      bus.on('QUEST_COMPLETED', ({ questId }) => {
        events.push(questId);
      });
      const order = [first, second, last];
      const discoveries = new DiscoveryService(saves, bus);
      const initial = new QuestEngine(saves, bus);
      for (const c of order)
        expect(new CritterQuest(c, initial, discoveries).visit('den')).toBe('searching');
      initial.destroy();
      for (const [index, c] of order.entries()) {
        const active = new QuestEngine(saves, bus);
        expect(new CritterQuest(c, active, discoveries).visit('spot')).toBe('following');
        active.destroy();
        const resumed = new QuestEngine(saves, bus);
        const quest = new CritterQuest(c, resumed, discoveries);
        expect(quest.stage()).toBe('following');
        expect(crossingProgress(saves.load()).open).toBe(false);
        expect(quest.visit('den')).toBe('home');
        expect(quest.visit('den')).toBe('home');
        const goals = buildWonderbookGoalEntries(saves.load()!, {
          knownFriends: 0,
          totalFriends: 1,
        }).filter((g) => g.id.endsWith('-home'));
        expect(crossingProgress(saves.load()).open).toBe(index === order.length - 1);
        expect(goals.filter((g) => g.complete)).toHaveLength(index + 1);
        expect(goals.every((g) => g.description.includes(index + 1 + ' of 3 home'))).toBe(true);
        resumed.destroy();
      }
      expect(events).toEqual(order.map((c) => c.quest));
    });
  }
}
