import type { ItemDefinition, ItemId } from './contentTypes';

export const VICTORY_CAFE_STOCK = [
  { itemId: 'item:berry-bun', price: 1 },
  { itemId: 'item:victory-star-biscuit', price: 2 },
  { itemId: 'item:victory-pink-lemonade', price: 2 },
] as const satisfies readonly { itemId: ItemId; price: number }[];

export const UNICART_PAINTS = [
  { id: 'royal-purple', name: 'Royal Purple', price: 0, itemId: null, colour: 0x935ac1 },
  {
    id: 'crystal-blue',
    name: 'Crystal Blue',
    price: 8,
    itemId: 'item:unicart-crystal-blue',
    colour: 0x4faedd,
  },
  {
    id: 'sunset-coral',
    name: 'Sunset Coral',
    price: 8,
    itemId: 'item:unicart-sunset-coral',
    colour: 0xe77f81,
  },
] as const satisfies readonly {
  id: string;
  name: string;
  price: number;
  itemId: ItemId | null;
  colour: number;
}[];

export const UNICART_ACCESSORIES = [
  { id: 'none', name: 'Plain trim', price: 0, itemId: null, colour: 0xffd366 },
  {
    id: 'star',
    name: 'Starlight Badge',
    price: 5,
    itemId: 'item:unicart-starlight-badge',
    colour: 0xffe49a,
  },
  {
    id: 'stripe',
    name: 'Racing Stripes',
    price: 6,
    itemId: 'item:unicart-racing-stripes',
    colour: 0xfff2df,
  },
] as const satisfies readonly {
  id: string;
  name: string;
  price: number;
  itemId: ItemId | null;
  colour: number;
}[];

export const CHAMPIONSHIP_VILLAGE_SHOP_ITEMS = [
  {
    id: 'item:victory-star-biscuit',
    name: 'Star Biscuit',
    description: 'A golden, star-shaped biscuit from Victory Café.',
    category: 'food',
    icon: '⭐',
  },
  {
    id: 'item:victory-pink-lemonade',
    name: 'Pink Lemonade',
    description: 'A cold glass of pink lemonade from Victory Café.',
    category: 'food',
    icon: '🍋',
    drink: true,
  },
  ...[...UNICART_PAINTS, ...UNICART_ACCESSORIES].flatMap(({ name, itemId }) =>
    itemId
      ? [
          {
            id: itemId,
            name,
            description: 'A Champion Unicart style. Fit it at the Unicart Showroom.',
            category: 'collectable' as const,
            icon: '🏎️',
          },
        ]
      : [],
  ),
] satisfies readonly ItemDefinition[];
