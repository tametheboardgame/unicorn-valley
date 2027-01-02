import { stockPlates } from './shopstock.mjs';
import { hearth, room, threshold } from './shoprooms.mjs';
import {
  cabinet,
  pastryCase,
  carousel,
  wheel,
  plaque,
  cakeTable,
  cake,
  dome,
  recipes,
  cafe,
  stool,
} from './patisserie.mjs';
import { desk, rack, island, mirror, silvering } from './atelier.mjs';

export function plates() {
  const fireFrames = 20;
  return [
    ...stockPlates(),
    ...Array.from({ length: fireFrames }, (_, i) => [
      `hearth-${String(i).padStart(2, '0')}`,
      144,
      88,
      (b) => hearth(b, i / fireFrames),
    ]),
    ['bakery', 1000, 720, (b) => room(b, true)],
    ['accessory-shop', 1000, 720, (b) => room(b, false)],
    ['exit-gap', 394, 210, (b) => b.at(51, 40, () => threshold(b))],
    ['light', 220, 166, (b) => b.glow(110, 83, 110, '#ffaf409a', 0.75)],
    ['counter', 420, 126, (b) => cabinet(b)],
    ['patisserie-case', 420, 185, (b) => pastryCase(b, false)],
    ['bread-case', 420, 185, (b) => pastryCase(b, true)],
    ['cupcake-display', 180, 191, carousel],
    ['doughnut-display', 180, 191, wheel],
    ['plaque', 158, 42, plaque],
    ['recipe-shelf', 130, 209, recipes],
    ['cake-table', 332, 133, cakeTable],
    ['wobbly-cake', 258, 226, cake],
    ['magic-cake-dome', 268, 254, dome],
    ['cafe-table', 222, 166, cafe],
    ['cafe-stool', 68, 68, stool],
    ['style-desk', 420, 220, desk],
    ['wall-rack', 197, 300, rack],
    ['display-ribbons', 240, 170, (b) => island(b, false)],
    ['display-home', 240, 170, (b) => island(b, true)],
    ['mirror', 206, 258, mirror],
    ['silvering', 144, 178, silvering],
  ];
}
