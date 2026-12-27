import type Phaser from 'phaser';
import { getRaceScenery } from '../racing/RaceScenery';
import { isBridge } from '../racing/RaceTrack';

export const VISUAL_TIGHTENING_DETAIL_NAME = 'visual-tightening-detail';

export const KIT = 'race-festival';
// Source rectangles in the 1254-square master. The shipped atlas is downsampled.
export const parts = {
  flowers: [10, 143, 396, 168],
  crystals: [425, 121, 390, 186],
  ferns: [836, 131, 410, 181],
  shells: [0, 502, 399, 229],
  log: [419, 555, 412, 168],
  rail: [844, 524, 402, 216],
  flag: [104, 837, 265, 389],
  sparkle: [467, 852, 314, 327],
  gate: [838, 821, 409, 396],
};

export function loadRaceKit(scene: Phaser.Scene) {
  if (!scene.textures.exists(KIT)) scene.load.image(KIT, 'art/racing/festival.webp');
}
export function painted(
  scene: Phaser.Scene,
  part: keyof typeof parts,
  x: number,
  y: number,
  w: number,
  h: number,
  depth: number,
) {
  if (!scene.textures.exists(KIT)) return null;
  preparePart(scene, part);
  return scene.add.image(x, y, KIT, part).setOrigin(0.5, 1).setDisplaySize(w, h).setDepth(depth);
}

// The race scene owns its verge. Never add a second, fixed-height layer
// during POST_STEP or decorate the surf with land props.
export function plantVerge(
  scene: Phaser.Scene,
  id: string,
  start: number,
  end: number,
  width: number,
  ground: (x: number) => number,
  slope: (x: number) => number,
) {
  const landmark = getRaceScenery(id).landmark;
  const flora =
    landmark === 'dune'
      ? 'shells'
      : landmark === 'pine'
        ? 'ferns'
        : landmark === 'crystal'
          ? 'crystals'
          : 'flowers';
  for (let x = 22, i = 0; x < width + 90; x += 129 + (i % 4) * 23, i++) {
    if (isBridge(x - start, id)) continue;
    const size = 99 + ((i * 37) % 73);
    const y = ground(x);
    painted(
      scene,
      i % 4 === 1 && flora === 'crystals' ? 'flowers' : flora,
      x,
      y + 127 + (i % 3) * 12,
      size,
      size * (flora === 'shells' ? 0.56 : 0.45),
      8,
    )
      ?.setName(VISUAL_TIGHTENING_DETAIL_NAME)
      .setFlipX(i % 2 === 1)
      .setRotation(slope(x));
    if (Math.abs(x - end) < 148 || x < start + 65) continue;
    painted(scene, flora, x, y - 57, size * 0.63, size * 0.26, 5)
      ?.setName(VISUAL_TIGHTENING_DETAIL_NAME)
      .setFlipX(i % 3 === 1)
      .setRotation(slope(x));
  }
}

export function preparePart(scene: Phaser.Scene, part: keyof typeof parts) {
  const texture = scene.textures.get(KIT);
  if (texture.has(part)) return;
  const [sx, sy, sw, sh] = parts[part].map((value) =>
    Math.round((value * texture.source[0].width) / 1254),
  );
  texture.add(part, 0, sx, sy, sw, sh);
}
