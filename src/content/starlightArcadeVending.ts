import type { ItemDefinition, ItemId } from './contentTypes';

export const STARLIGHT_VENDING_ITEMS = [
  {
    id: 'item:pier-fizz',
    name: 'Pier Fizz',
    description: 'A cold bottle of sparkling moonberry fizz from Starlight Pier.',
    category: 'food',
    icon: '🫐',
    drink: true,
  },
] as const satisfies readonly ItemDefinition[];

export const STARLIGHT_VENDING_STOCK = {
  'pier-fizz': [
    { id: 'item:pier-fizz', tickets: 3 },
    { id: 'item:victory-pink-lemonade', tickets: 4 },
  ],
  'moon-munchies': [
    { id: 'item:cloud-biscuit', tickets: 3 },
    { id: 'item:berry-bun', tickets: 4 },
  ],
} as const satisfies Readonly<Record<string, readonly { id: ItemId; tickets: number }[]>>;

export type StarlightVendingMachine = keyof typeof STARLIGHT_VENDING_STOCK;
