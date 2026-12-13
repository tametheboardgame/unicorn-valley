import type { ItemId } from './contentTypes';

export const STARLIGHT_VENDING_STOCK = {
  'pier-fizz': [
    { code: '11', id: 'item:pier-fizz', tickets: 3 },
    { code: '12', id: 'item:victory-pink-lemonade', tickets: 4 },
    { code: '13', id: 'item:arcade-apple-pop', tickets: 3 },
    { code: '14', id: 'item:arcade-orange-soda', tickets: 3 },
    { code: '15', id: 'item:arcade-coconut-water', tickets: 4 },
    { code: '16', id: 'item:arcade-blueberry-slush', tickets: 5 },
  ],
  'moon-munchies': [
    { code: '21', id: 'item:cloud-biscuit', tickets: 3 },
    { code: '22', id: 'item:berry-bun', tickets: 4 },
    { code: '23', id: 'item:victory-star-biscuit', tickets: 4 },
    { code: '24', id: 'item:moon-sugar-ring', tickets: 4 },
    { code: '25', id: 'item:berry-cloud-cupcake', tickets: 5 },
    { code: '26', id: 'item:rainbow-glaze-doughnut', tickets: 5 },
  ],
} as const satisfies Readonly<
  Record<string, readonly { code: string; id: ItemId; tickets: number }[]>
>;

export type StarlightVendingMachine = keyof typeof STARLIGHT_VENDING_STOCK;
