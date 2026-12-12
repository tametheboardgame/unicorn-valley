import type { ItemDefinition } from './contentTypes';

export const STARLIGHT_ARCADE_PRIZES = [
  {
    id: 'item:moon-shell-pin',
    name: 'Moon Shell Pin',
    description: 'A pearly crescent pin from the Starlight Arcade prize counter.',
    category: 'collectable',
    icon: '🐚',
    tickets: 3,
  },
  {
    id: 'item:pier-lantern-charm',
    name: 'Pier Lantern Charm',
    description: 'A tiny golden lantern from the Starlight Arcade prize counter.',
    category: 'collectable',
    icon: '🏮',
    tickets: 6,
  },
] as const satisfies readonly (ItemDefinition & { tickets: number })[];
