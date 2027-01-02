import { shell, starfish } from './strand.mjs';
export function stories() {
  return [
    [
      'coral-story-table',
      110,
      76,
      (b) => {
        b.oval(55, 65, 53, 9, '#a67d6652');
        for (const x of [18, 78]) b.box(x, 30, 13, 36, 5, '#97574a', b.ink, 3);
        b.box(4, 18, 102, 35, 14, b.grad(20, 47, '#fed28b', '#bc644b'), b.ink, 3);
        b.box(4, 13, 102, 30, 11, '#ffe4a6', b.ink, 3);
        b.path('M28 16H88L83 51L58 64L28 53Z', '#55cbbb', '#6d4361', 2);
        b.line('M31 46L58 55L82 44', '#fff7bb', 3);
        shell(b, 47, 21, 0.78);
        shell(b, 75, 20, 0.61, true);
        b.star(58, 47, 8);
      },
    ],
    ...['shell-story-circle', 'shell-story-display'].map((id, i) => [
      id,
      124,
      88,
      (b) => {
        b.oval(62, 47, 56, 31, b.grad(16, 75, '#e3956e', '#fff0b7'), '#784358', 3);
        b.oval(62, 44, 49, 26, '#596997', '#ffdeb3', 3);
        for (let j = 0; j < 3; j++) {
          const x = 34 + j * 28,
            y = j === 1 ? 32 : 49;
          b.oval(x, y, 13, 12, '#374776', '#fbcd8a', 2);
          if (i) shell(b, x, y, 0.54, j === 1);
          else b.star(x, y, 8, '#fffce6');
        }
      },
    ]),
    [
      'skipper-route-sketch',
      92,
      72,
      (b) => {
        b.oval(43, 56, 42, 11, '#70455a47');
        b.path('M4 40L16 19L82 27L72 60L9 56Z', '#ffeabb', '#aa6749', 3);
        b.line('M20 38Q50 61 58 37L69 41', '#c55c56', 3);
        b.path('M15 13L38 2L59 19L30 46Z', '#fa7970', b.ink, 3);
        b.path('M15 13L36 17L30 46Z M38 2L59 19L36 17Z', '#ffdb75');
        b.line('M29 46Q40 55 50 55T76 66', b.ink, 2);
        b.star(52, 55, 7, '#fe7a81');
      },
    ],
    [
      'dune-wind-marker',
      120,
      68,
      (b) => {
        for (const y of [15, 30, 45])
          b.line(`M8 ${y}q28 -13 46 0 t42 -6 q9 -13 -6 -9`, '#fff9cf', 4);
        b.star(108, 30, 10);
      },
    ],
    [
      'moonlit-cross-breeze',
      112,
      82,
      (b) => {
        b.glow(56, 40, 39, '#ffefa4e6');
        b.oval(56, 47, 50, 25, null, '#fffff5', 3, -0.33);
        b.oval(56, 47, 50, 25, null, '#fff593', 3, 0.33);
        b.path('M68 8Q25 5 33 43Q46 75 83 41Q45 44 68 8Z', '#fff3a1', '#955384', 3);
        b.star(75, 22, 14, '#fffef4');
      },
    ],
    [
      'beachcombing-basket',
      94,
      90,
      (b) => {
        b.oval(47, 75, 42, 10, '#8944574d');
        b.line('M18 42 C13 -7 77 -7 77 42', b.ink, 10);
        b.line('M18 42 C13 -7 77 -7 77 42', '#ffc461', 5);
        b.box(11, 40, 72, 37, 14, b.grad(39, 79, '#d27a47', '#ffc159', '#b65b4b'), b.ink, 3);
        for (let i = 0; i < 6; i++) b.line(`M${19 + i * 11} 49v20`, '#9e4743', 3);
        shell(b, 33, 35, 0.7, true);
        starfish(b, 57, 31, 16, '#ff9973');
        b.box(6, 36, 82, 14, 6, '#ffcf73', b.ink, 3);
        b.star(47, 54, 12);
      },
    ],
    [
      'shoreline-route-board',
      89,
      70,
      (b) => {
        b.at(
          44,
          32,
          () => {
            b.box(-41, -22, 82, 54, 6, '#ffe0a1', b.ink, 3);
            for (let i = 0; i < 6; i++)
              for (let j = 0; j < 3; j++)
                b.box(i * 12 - 36, j * 14 - 16, 12, 14, 1, (i + j) % 2 ? '#4b4460' : '#fffade');
          },
          -0.16,
        );
      },
    ],
  ];
}
