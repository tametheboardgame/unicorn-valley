import { crossings, type Crossing } from './CritterCrossingRules';

// L / R link adjacent lanes, a dot leaves a gap. Stars use lane numbers from the left.
function trip(friend: number, start: number, bridges: string, stars: string): Crossing {
  return {
    friend,
    start,
    bridges: Array.from(bridges, (c) => (c === 'L' ? 0 : c === 'R' ? 1 : -1)),
    stars: Array.from(stars, (c) => (c === '.' ? -1 : Number(c))),
  };
}
export const levelNames = [
  'Lily Pond',
  'First Starlight',
  'Twinkle Bend',
  'Willow Run',
  'Honey Falls',
  'Fern Hollow',
  'Moonlit Rapids',
  'Aurora Reach',
  'Comet Creek',
  'Starfall Summit',
];
export const crossingLevels: readonly (readonly Crossing[])[] = [
  crossings,
  [
    trip(0, 2, '.L.R', '..1'),
    trip(2, 1, 'L...', '0..'),
    trip(1, 1, 'R.LL', '..1'),
    trip(2, 1, '.LRR', '..2'),
    trip(1, 1, 'RL.R', '.0.'),
    trip(0, 1, 'L.LL', '.2.'),
  ],
  [
    trip(0, 0, 'L.RL', '1.0'),
    trip(2, 1, 'LRRR', '0.2'),
    trip(1, 0, '..LR', '01.'),
    trip(2, 2, 'R.RL', '12.'),
    trip(1, 1, '.RR.', '1.2'),
    trip(0, 2, 'LLL.', '2.1'),
  ],
  [
    trip(0, 1, '...RR', '0.1.'),
    trip(2, 1, '...LL', '.21.'),
    trip(1, 2, 'RLL.L', '.2.1'),
    trip(2, 2, 'R.RLR', '21..'),
    trip(1, 2, 'LL.RR', '.2.0'),
    trip(0, 1, 'LRR.L', '.1.0'),
  ],
  [
    trip(0, 1, '..R..', '210.'),
    trip(2, 0, 'L..LL', '012.'),
    trip(1, 1, 'RL..L', '012.'),
    trip(2, 0, 'L..RR', '0.21'),
    trip(1, 0, 'L.LRR', '01.2'),
    trip(0, 0, 'R.R..', '12.0'),
  ],
  [
    trip(0, 1, 'R.RRLR', '0.12.'),
    trip(2, 0, '.RL.LR', '..012'),
    trip(1, 1, 'L..L.R', '12..0'),
    trip(2, 2, 'LL..LR', '10..2'),
    trip(1, 1, '.L.L.R', '2..01'),
    trip(0, 2, 'R.RRR.', '2..01'),
  ],
  [
    trip(0, 2, 'R..R.L', '2.101'),
    trip(2, 1, 'RL.LLR', '0.012'),
    trip(1, 0, 'LRLL.L', '112.0'),
    trip(2, 2, 'RL.LRR', '2101.'),
    trip(1, 1, 'RR...L', '0012.'),
    trip(0, 0, 'RLLL..', '0.121'),
  ],
  [
    trip(0, 1, 'R.RLL.R', '0.12.0'),
    trip(2, 1, '.LLLLLR', '2.0.12'),
    trip(1, 0, '.L...R.', '1210..'),
    trip(2, 1, '.LLR.LR', '.2101.'),
    trip(1, 2, '..RLRRL', '.01.21'),
    trip(0, 1, '...LL.R', '.0121.'),
  ],
  [
    trip(0, 2, '.R....R', '1.2101'),
    trip(2, 1, '.LR.RR.', '.12101'),
    trip(1, 2, 'RLRRL.R', '21012.'),
    trip(2, 1, '.LR..LR', '210.11'),
    trip(1, 2, 'LRR.LRL', '101.21'),
    trip(0, 0, '.RRRR..', '01012.'),
  ],
  [
    trip(0, 2, '.LR.R.LR', '101222.'),
    trip(2, 2, '..L..LR.', '10012.2'),
    trip(1, 2, 'LL..R.LR', '1210.00'),
    trip(2, 0, '.LRLRR.L', '1.21011'),
    trip(1, 0, 'RRR.RLL.', '10.2100'),
    trip(0, 2, 'R..RLR.R', '.122101'),
  ],
];
