import { expect, test } from 'vitest';
import checkedInLibrary from '../../docs/quests/QUEST-LIBRARY.md?raw';
import { renderQuestLibrary, validateQuestRoutes } from '../../scripts/quests/library';
import { questRoutes } from '../../scripts/quests/routes';

test('the checked-in quest library reflects the live registry and route notes', () => {
  expect(checkedInLibrary).toBe(renderQuestLibrary());
});

test('every registered quest needs a route, and live progression cannot depend on a future gate', () => {
  const id = 'quest:willows-moonflowers';
  expect(() => validateQuestRoutes(questRoutes.filter((route) => route.id !== id))).toThrow(
    `Missing quest library route for ${id}`,
  );
  expect(() =>
    validateQuestRoutes(
      questRoutes.map((route) =>
        route.id === id
          ? { ...route, requires: [{ id: 'future:candyland', condition: 'Open the park.' }] }
          : route,
      ),
    ),
  ).toThrow('Prerequisite future:candyland is unavailable');
});

test('the route library rejects circular prerequisites', () => {
  const id = 'quest:willows-moonflowers';
  expect(() =>
    validateQuestRoutes(
      questRoutes.map((route) =>
        route.id === id
          ? {
              ...route,
              requires: [
                { id: 'quest:willow-moonflowers-after-dark', condition: 'Finish the follow-up.' },
              ],
            }
          : route,
      ),
    ),
  ).toThrow('Circular prerequisite');
});
