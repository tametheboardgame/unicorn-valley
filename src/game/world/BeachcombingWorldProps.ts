import type Phaser from 'phaser';
import { drawConceptIcon } from '../ui/ConceptUi';
import { sunriseSpiral } from '../visual/SunriseSpiralArt';
import { painted } from '../visual/VisualTighteningManager';
import type { MapPoint } from './MapTraversal';
import { worldDepthForY } from './WorldDepth';

/** Ground the existing supply interactions in the approved picnic-basket
 * silhouette (same body/handle palette) and existing shell/book art. */
export function createBeachcombingSupplyProp(
  scene: Phaser.Scene,
  point: MapPoint,
  name: string,
  notebook: boolean,
): Phaser.GameObjects.Container {
  const shadow = scene.add.ellipse(0, 31, 92, 16, 0xa95d43, 0.2);
  const body = scene.add.ellipse(0, 9, 90, 58, 0xb77b43, 0.98).setStrokeStyle(4, 0x81542f, 0.9);
  const handle = scene.add
    .arc(0, -18, 38, 196, 344, false, 0x000000, 0)
    .setStrokeStyle(5, 0x81542f, 0.9);
  const shell = sunriseSpiral(scene, notebook ? -24 : 0, 0, notebook ? 24 : 42);
  const contents: Phaser.GameObjects.GameObject[] = [shadow, body, handle, shell];
  if (notebook) {
    const book = scene.add.graphics();
    drawConceptIcon(book, 'book', 12, -1, 1.35);
    contents.push(book);
  }
  return scene.add
    .container(point.x, point.y, contents)
    .setName(name)
    .setDepth(worldDepthForY(point.y + 28, 0.44));
}

/** The specific Sunrise Spiral has its own approved asset. Other discoveries
 * share the existing beach-verge shell cluster and retain their individual
 * moon/wave glyph as a small clue on that prop, not a floating waypoint. */
export function createGroundedBeachShell(
  scene: Phaser.Scene,
  point: MapPoint,
  id: string,
  clue: string,
  spiral: boolean,
): Phaser.GameObjects.Container {
  const shadow = scene.add.ellipse(0, 18, spiral ? 62 : 90, 12, 0xa95d43, 0.22);
  const shell = spiral
    ? sunriseSpiral(scene, 0, -7, 62)
    : (painted(scene, 'shells', 0, 22, 94, 54, 0) ?? sunriseSpiral(scene, 0, -7, 52));
  const children: Phaser.GameObjects.GameObject[] = [shadow, shell];
  if (!spiral) {
    children.push(
      scene.add
        .text(20, 0, clue, { fontFamily: 'system-ui, sans-serif', fontSize: '16px' })
        .setOrigin(0.5),
    );
  }
  // Small, grounded treasure glint; never bob or scale the physical shell.
  children.push(scene.add.star(-20, -18, 4, 2, 6, 0xfffcea).setStrokeStyle(1, 0xffb82e));
  return scene.add
    .container(point.x, point.y, children)
    .setName(id)
    .setDepth(worldDepthForY(point.y + 18, 0.5));
}
