import type Phaser from 'phaser';
import type { InteriorBrush } from './InteriorPainting';
import { worldDepthForY } from './WorldDepth';
import { CRYSTAL_BROOK_GROTTO_CUE } from './CrystalBrookMap';
import { scenery } from './WorldScenery';

const ink = '#273650',
  gold = '#f1b765',
  ivory = '#fff4ca';
function gem(p: InteriorBrush, x: number, y: number) {
  p.c.save();
  p.c.translate(x, y);
  p.path('M0 -17 L11 -3 L6 9 L0 14 L-8 6 L-10 -4Z', '#6ddde6', ink, 2.6);
  p.path('M0 -13 L7 -3 L1 7Z', '#377fb0');
  p.path('M-1 -13 L-8 -3 L-3 3Z', ivory);
  p.c.restore();
}

// Text stays native to Phaser, clear of the filigree on every sign.
export function brookSign(scene: Phaser.Scene, text: string) {
  const sign = scenery(scene, 'brook-art:sign')(
    'stone',
    0,
    4,
    302,
    102,
    (p) => {
      p.oval(151, 85, 122, 13, '#1c404866');
      p.path(
        'M10 69L19 23L64 13L243 10L281 21L294 66L261 87L39 88Z',
        p.gradient(13, 89, '#9bbbb7', '#5a8496', '#385273'),
        ink,
        4,
      );
      p.box(26, 21, 250, 53, 22, '#21475f', ink, 4);
      p.box(27, 22, 248, 49, 21, '#21475f', gold, 3);
      p.line(ivory, 2.6, 52, 25, 135, 25);
      for (const x of [24, 278]) {
        p.oval(x, 47, 15, 18, gold, ink, 3);
        gem(p, x, 47);
      }
      for (let i = 0; i < 6; i++) {
        const x = i % 2 ? 247 + i * 6 : 47 - i * 5;
        p.oval(x, 81, 13, 7, '#479761', '#23575a', 2);
        p.flower(x + 4, 78, 6, i % 3 ? '#ffcf97' : '#eef8ff');
      }
    },
    0,
  );
  const label = scene.add
    .text(0, 0, text, {
      color: '#fff7cf',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      align: 'center',
    })
    .setOrigin(0.5);
  if (label.width > 218) label.setScale(218 / label.width);
  return [sign, label];
}

// Echo pauses just south of this plinth. Raise the lettering above her
// nameplate, keeping the stone foot aligned with the existing collider.
export function grottoWaymark(scene: Phaser.Scene) {
  const { x, y } = CRYSTAL_BROOK_GROTTO_CUE;
  const base = scenery(scene, 'brook-art:sign')(
    'grotto-foot',
    0,
    -12,
    284,
    112,
    (p) => {
      p.oval(142, 94, 137, 15, '#193a5355');
      const stone = p.gradient(16, 91, '#213753', '#6092a3', '#365673');
      for (const cx of [46, 238]) {
        p.box(cx - 15, 13, 30, 76, 6, stone, ink, 4);
        p.line('#86c0c9', 3, cx - 9, 34, cx - 9, 73);
        p.box(cx - 21, 72, 42, 12, 5, gold, ink, 3);
        gem(p, cx, 53);
      }
      p.path('M23 82H262L273 95H11Z', stone, ink, 4);
      p.line('#b0e3dc', 3, 28, 85, 128, 85);
      p.foliage(23, 92, 18, '#ffeece');
      p.foliage(261, 92, 18, '#dfc8ff');
    },
    0,
  ).setName('exploration-geometry-presentation-anchor');
  const [slab, label] = brookSign(scene, 'Prism Grotto ↘');
  slab.y -= 69;
  label.y -= 69;
  scene.add
    .container(x, y, [base, slab, label])
    .setName('region-branch-cue:prism-grotto')
    .setDepth(worldDepthForY(y, 0.45));
}

export function cupArch(scene: Phaser.Scene) {
  const gate = scenery(scene, 'brook-art:sign')(
    'raceway',
    0,
    57,
    394,
    220,
    (p) => {
      p.oval(197, 192, 180, 23, '#215a766b');
      for (const x of [56, 338]) {
        p.box(
          x - 21,
          28,
          42,
          158,
          10,
          p.gradient(30, 180, '#bcffff', '#68cae9', '#7471af'),
          ink,
          5,
        );
        p.line('#f3ffff', 5, x - 11, 49, x - 11, 161);
        for (const y of [59, 150, 176]) p.box(x - 29, y, 58, 16, 7, gold, ink, 4);
        p.oval(x, 114, 19, 24, '#435987', ink, 4);
        gem(p, x, 114);
        for (const s of [-1, 1]) {
          p.c.save();
          p.c.translate(x + 26 * s, 187);
          p.c.rotate(s * 0.3);
          p.path('M-12 0L-14 -23L0 -58L13 -25L11 0Z', s === 1 ? '#baa7ff' : '#7ce7ff', ink, 3);
          p.line(ivory, 3, -10, -23, 0, -50, 0, -24);
          p.c.restore();
          p.foliage(x + s * 24, 186, 19, '#6cd18b');
        }
      }
      p.box(30, 13, 334, 67, 26, '#28648a', ink, 7);
      p.box(35, 17, 324, 52, 21, '#254566', gold, 4);
      for (const x of [53, 341]) gem(p, x, 45);
      p.path('M160 16L197 2L234 16L226 26H168Z', gold, ink, 3);
      p.star(197, 14, 9, ivory);
    },
    0,
  );
  const label = scene.add
    .text(0, -9, 'THE CRYSTAL CUP RACEWAY', {
      color: ivory,
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
    })
    .setOrigin(0.5);
  if (label.width > 255) label.setScale(255 / label.width);
  return [
    gate,
    label,
    scene.add
      .text(0, 98, '↑', {
        color: ivory,
        stroke: ink,
        strokeThickness: 5,
        fontSize: '34px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5),
  ];
}
