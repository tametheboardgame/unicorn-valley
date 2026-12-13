import type { ItemDefinition } from './contentTypes';

export const STARLIGHT_VENDING_ITEMS = [
  {
    id: 'item:pier-fizz',
    name: 'Pier Fizz',
    description: 'A cold bottle of sparkling moonberry fizz from Starlight Pier.',
    icon: '🫐',
    category: 'food',
    drink: true,
  },
  { id: 'item:arcade-apple-pop', name: 'Apple Pop', icon: '🍏', category: 'food', drink: true },
  { id: 'item:arcade-orange-soda', name: 'Orange Soda', icon: '🍊', category: 'food', drink: true },
  {
    id: 'item:arcade-coconut-water',
    name: 'Coconut Water',
    icon: '🥥',
    category: 'food',
    drink: true,
  },
  {
    id: 'item:arcade-blueberry-slush',
    name: 'Blueberry Slush',
    icon: '🥤',
    category: 'food',
    drink: true,
  },
] as const satisfies readonly ItemDefinition[];
