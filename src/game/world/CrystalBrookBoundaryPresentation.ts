import type Phaser from 'phaser';
import { CRYSTAL_BROOK_BOUNDARY_ROCKS, type CrystalBrookBoundaryRockKind } from './CrystalBrookMap';
import { worldDepthForY } from './WorldDepth';
import { brookArt } from './CrystalBrookArt';
import type { InteriorBrush } from './InteriorPainting';

// Six silhouettes, scaled and rotated at the original blocking footprints.
const silhouettes: Record<CrystalBrookBoundaryRockKind, string> = {
  rounded: 'M4 83 Q3 19 84 9 Q177 -4 203 63 Q218 116 147 128 Q37 147 4 83Z',
  slab: 'M6 111 L17 32 L73 8 L171 15 L205 57 L198 115 L127 133 L44 130Z',
  lopsided: 'M6 116 L27 52 L78 6 L165 22 L205 73 L172 127 L63 133Z',
  spire: 'M5 128 L32 57 L78 4 L108 58 L143 14 L198 77 L203 126Z',
  stack: 'M5 110 L10 74 L44 62 L54 23 L146 7 L175 39 L171 60 L202 75 L205 124 L90 132Z',
  shelf: 'M5 93 L16 44 L63 23 L170 18 L206 68 L201 109 L164 122 L44 124Z',
};

function ledge(p: InteriorBrush, kind: CrystalBrookBoundaryRockKind) {
  const d = silhouettes[kind];
  p.path(d, p.gradient(0, 132, '#82b8b8', '#477587', '#31445e'), '#18384d', 5);
  p.c.save();
  p.c.clip(new Path2D(d));
  p.path('M-10 7H220V43L148 65L79 53L42 77L-9 68Z', '#89b7ae');
  p.path('M-8 66L45 74L73 51L55 116L8 115Z', '#5d8d99');
  p.path('M57 135L87 74L120 90L156 62L172 121Z', '#26365377');
  p.path('M158 61L202 40L182 115L135 132Z', '#457489');
  p.line('#c3dfc5', 3, 9, 58, 43, 72, 78, 51, 143, 63, 176, 48);
  p.line('#223e5d', 3, 78, 56, 88, 76, 81, 89, 83, 117);
  p.line('#3c6573', 3, 83, 87, 95, 90, 100, 99);
  p.line('#b8d5ca', 2, 38, 95, 58, 91, 66, 83);
  p.c.restore();
  const start = kind === 'rounded' ? 56 : kind === 'spire' ? 67 : 74;
  for (let j = 0; j < 8; j++) {
    const x = start + j * 10,
      y = kind === 'shelf' ? 29 : 21 + Math.sin(j * 0.8) * 6;
    if (kind === 'spire' && j > 1 && j < 6) continue;
    p.oval(x, y + 5, 13, 10, '#24595a');
    p.oval(x, y + 1, 11, 8, j % 3 ? '#70aa6d' : '#8bc86e');
    p.line('#d7ed88', 2, x - 6, y - 2, x - 2, y - 5, x + 2, y - 5);
    if (j % 3 === 0) {
      p.line('#255460', 3, x, y, x - 4, y + 21, x + 2, y + 38);
      for (let k = 0; k < 4; k++)
        p.oval(
          x + (k % 2 ? -7 : 1),
          y + 11 + k * 7,
          7,
          3,
          '#8acb70',
          '#2e675c',
          1.6,
          k % 2 ? 0.84 : -0.87,
        );
    }
  }
  if (kind === 'spire' || kind === 'stack') {
    p.path('M130 75L122 39L136 17L150 36L145 73Z', '#84e8f5', '#22546e', 3);
    p.path('M124 39L136 20L134 62Z', '#e3fff7');
    p.star(134, 32, 6);
  }
}

export function brookLedge(
  scene: Phaser.Scene,
  kind: CrystalBrookBoundaryRockKind,
  rock: { x: number; y: number; width: number; height: number; angle: number },
  depth: number,
) {
  return brookArt(scene)('ledge-' + kind, rock.x, rock.y, 210, 138, (p) => ledge(p, kind), depth)
    .setDisplaySize(rock.width, rock.height)
    .setAngle(rock.angle);
}

export function createCrystalBrookBoundaryPresentation(scene: Phaser.Scene): void {
  for (const rock of CRYSTAL_BROOK_BOUNDARY_ROCKS) {
    // Keep the east rock layer between the trunks and overhead crowns.
    const depth =
      rock.x >= 3310 && rock.y >= 250 ? 6.05 : worldDepthForY(rock.y + rock.height * 0.42, 0.18);
    brookLedge(scene, rock.kind, rock, depth).setName(
      'crystal-brook:boundary:rock:' + rock.kind + ':' + rock.id,
    );
  }
}
