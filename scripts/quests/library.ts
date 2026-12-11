import type { QuestStep } from '../../src/content/contentTypes';
import {
  characterRegistry,
  discoveryRegistry,
  itemRegistry,
  questRegistry,
} from '../../src/content/registries';
import { type QuestRoute, questRoutes } from './routes';

const quests = new Map(questRegistry.values().map((quest) => [String(quest.id), quest]));
const index = new Map(questRoutes.map((route) => [route.id, route]));

const kindLabels = {
  quest: 'Quest',
  story: 'Discovery story',
  unlock: 'Playable unlock',
  future: 'Future route',
  reference: 'Technical or legacy',
};

export function validateQuestRoutes(routes: readonly QuestRoute[]): void {
  const routeById = new Map(routes.map((route) => [route.id, route]));
  if (routeById.size !== routes.length) throw new Error('Duplicate quest library route ID.');

  for (const id of quests.keys()) {
    if (!routeById.has(id)) throw new Error(`Missing quest library route for ${id}.`);
  }

  for (const route of routes) {
    if (!/^(?:quest|story|unlock|future):[a-z0-9-]+$/.test(route.id)) {
      throw new Error(`Invalid quest library route ID ${route.id}.`);
    }
    if (route.id.startsWith('quest:') && !quests.has(route.id)) {
      throw new Error(`Unknown quest definition ${route.id}.`);
    }

    if (!quests.has(route.id) && (!route.title || route.kind !== route.id.split(':')[0])) {
      throw new Error(`Missing title or matching route kind for ${route.id}.`);
    }
    if (!route.start.trim() || !route.outcome.trim() || !route.sources.length) {
      throw new Error(`Missing start, outcome or source for ${route.id}.`);
    }
    if (route.kind !== 'reference' && !route.areas.length) {
      throw new Error(`Missing area for ${route.id}.`);
    }

    const dependencies = route.requires ?? [];
    if (new Set(dependencies.map(({ id }) => id)).size !== dependencies.length) {
      throw new Error(`Duplicate prerequisite for ${route.id}.`);
    }
    for (const requirement of dependencies) {
      const target = routeById.get(requirement.id);
      if (!target || target.kind === 'future' || target.kind === 'reference') {
        throw new Error(`Prerequisite ${requirement.id} is unavailable for ${route.id}.`);
      }
      if (!requirement.condition.trim()) {
        throw new Error(`Missing prerequisite condition for ${route.id}.`);
      }
    }
  }

  const visited = new Set<string>();
  const active = new Set<string>();
  function visit(route: QuestRoute): void {
    if (active.has(route.id)) throw new Error(`Circular prerequisite at ${route.id}.`);
    if (visited.has(route.id)) return;
    active.add(route.id);
    for (const requirement of route.requires ?? []) {
      const requiredRoute = routeById.get(requirement.id);
      if (requiredRoute) visit(requiredRoute);
    }
    active.delete(route.id);
    visited.add(route.id);
  }
  for (const route of routes) visit(route);
}

function routeTitle(route: QuestRoute): string {
  return quests.get(route.id)?.name ?? route.title ?? route.id;
}

function routeAnchor(route: QuestRoute): string {
  return route.id.replace(':', '-');
}

function routeLink(id: string): string {
  const route = index.get(id);
  if (!route) throw new Error(`Quest library link target ${id} is missing.`);
  return `[${routeTitle(route)}](#${routeAnchor(route)})`;
}

function itemNames(ids: Parameters<typeof itemRegistry.get>[0][]): string {
  return ids.map((id) => itemRegistry.get(id).name).join(', ');
}

function stepLabel(step: QuestStep): string {
  switch (step.type) {
    case 'talk-to-character':
      return `Talk to ${characterRegistry.get(step.characterId).name}`;
    case 'collect-item':
      return `Collect ${step.quantity} × ${itemRegistry.get(step.itemId).name}`;
    case 'collect-items':
      return `Collect ${itemNames([...step.itemIds])}`;
    case 'unlock-discovery':
      return `Discover ${discoveryRegistry.get(step.discoveryId).name}`;
    case 'finish-race':
      return `${step.label} (\`${step.raceId}\`)`;
    case 'award-item':
      return `Award ${step.quantity} × ${itemRegistry.get(step.itemId).name}`;
    case 'consume-item':
      return `Use ${step.quantity} × ${itemRegistry.get(step.itemId).name}`;
    case 'consume-items':
      return `Use ${itemNames([...step.itemIds])}`;
    case 'award-friendship':
      return `Award ${step.amount} friendship with ${characterRegistry.get(step.characterId).name}`;
    case 'set-world-flag':
      return `Set \`${step.flagId}\` to \`${step.value}\``;
  }
}

export function renderQuestLibrary(): string {
  validateQuestRoutes(questRoutes);
  const areas = [...new Set(questRoutes.flatMap((route) => route.areas))].sort();
  const linksByArea = areas.map((area) => {
    const links = questRoutes
      .filter((route) => route.areas.includes(area))
      .map(({ id }) => routeLink(id));
    return `- **${area}** · ${links.join(' · ')}`;
  });
  const detail = questRoutes.map((route) => {
    const quest = quests.get(route.id);
    const prerequisites = (route.requires ?? []).map(
      ({ id, condition }) => `  - ${routeLink(id)}. ${condition}`,
    );
    const next = questRoutes
      .filter((candidate) => candidate.requires?.some(({ id }) => id === route.id))
      .map(({ id }) => routeLink(id));
    const steps = quest?.steps.map((step, position) => `${position + 1}. ${stepLabel(step)}`) ?? [];
    const sources = route.sources.map((source) => `[${source.split('/').at(-1)}](../../${source})`);
    const evidence =
      route.evidence ??
      (route.kind === 'reference'
        ? 'Registry or test reference.'
        : 'Source mapped. In-game route verification is open.');
    return [
      `<a name="${routeAnchor(route)}"></a>`,
      `### ${routeTitle(route)}`,
      '',
      `- \`${route.id}\` · ${kindLabels[route.kind ?? 'quest']}${route.areas.length ? ` · ${route.areas.join(', ')}` : ''}`,
      `- **Start.** ${route.start}`,
      `- **Outcome.** ${route.outcome}`,
      ...(prerequisites.length ? ['- **Prerequisites**', ...prerequisites] : []),
      ...(next.length ? [`- **Leads to** ${next.join(' · ')}`] : []),
      `- **Evidence.** ${evidence}`,
      `- **Source** ${sources.join(' · ')}`,
      ...(steps.length ? ['', '**Engine steps in order**', '', ...steps] : []),
    ].join('\n');
  });

  return [
    '# Quest and unlock library',
    '',
    'Generated with `npm run quest:library` from the live [quest registry](../../src/content/registries.ts) and [route notes](../../scripts/quests/routes.ts). Search on this page by name, area or ID.',
    '',
    `${quests.size} registry definitions and ${questRoutes.length - quests.size} additional routes. Source mapping describes the implemented rules. Each route records the evidence available for actual play.`,
    '',
    '## Find by area',
    '',
    ...linksByArea,
    '',
    '## Routes',
    '',
    ...detail.flatMap((section) => [section, '']),
  ].join('\n');
}
