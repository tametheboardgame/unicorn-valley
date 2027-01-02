import type Phaser from 'phaser';
import { scenery, carvedPanel } from './WorldScenery';
import { LANTERN_SIGN } from './WhisperingWoodsMap';
import { FIELD_SIGN } from './MoonflowerGladeMap';
import { worldDepthForY } from './WorldDepth';

const signs = {
  'moonflower-field': { text: 'Moonflower Field ↓', ...FIELD_SIGN },
  'lantern-clearing': { text: 'Lantern Clearing ↗', ...LANTERN_SIGN },
};

export function createBranchSign(scene: Phaser.Scene, id: keyof typeof signs) {
  const cue = signs[id];
  const field = id === 'moonflower-field';
  const board = scenery(scene, 'branch-sign')(
    id,
    0,
    12,
    270,
    108,
    (p) => {
      const edge = '#452e3e',
        gold = '#ffd082',
        light = '#fff4cd';
      // The post is centred on the shared map collider, 33 units below the lettering.
      p.oval(135, 94, 52, 10, '#21354361');
      p.box(127, 53, 16, 42, 4, '#965135', edge, 3);
      p.line('#edab5c', 3, 131, 66, 131, 90);
      p.foliage(116, 91, 12, field ? '#f3b0ee' : light);
      p.foliage(151, 91, 9, field ? light : '#afffa1');
      carvedPanel(p, 9, 11, 252, 54, field ? '#543b65' : '#17494b');
      p.star(244, 38, 5, gold);
      p.oval(30, 38, 24, 25, '#884738', edge, 3);
      p.oval(30, 37, 20, 21, field ? '#523e82' : '#1a5657', gold, 2);
      if (field) {
        p.flower(30, 37, 16, '#ffc9ee', gold, 8);
        p.star(30, 37, 8, light);
      } else {
        p.glow(30, 37, 23, '#ffbe49cc');
        p.path('M20 30H40L37 49H23Z', p.gradient(28, 49, light, '#ffac37'), edge, 2);
        p.path('M17 31L30 21L43 31ZM22 48H38L36 53H24Z', gold, edge, 2);
        p.star(30, 39, 8, light);
      }
    },
    0,
  );
  const label = scene.add
    .text(10, -4, cue.text, {
      color: '#fff6ce',
      fontFamily: 'system-ui, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      align: 'center',
    })
    .setOrigin(0.5);
  if (label.width > 174) label.setScale(174 / label.width);
  scene.add
    .container(cue.x, cue.y, [board, label])
    .setName(`region-branch-cue:${id}`)
    .setDepth(worldDepthForY(cue.y + 33, 0.45));
}
