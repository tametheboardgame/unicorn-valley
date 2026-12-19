import Phaser from 'phaser';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';
import { SCENE_MANIFEST } from '../scenes/SceneManifest';
import { bloomAt, bloomDelay, stages, varieties, type Variety } from './MoonflowerCycle';

export function preloadMoonflowers(scene: Phaser.Scene): void {
  for (const variety of varieties) {
    for (const stage of stages) {
      const name = `${variety}-${stage}`;
      const key = `moonflower-${name}`;
      if (!scene.textures.exists(key)) scene.load.image(key, `/art/moonflowers/${name}.png`);
    }
  }
}

type Grove = { seconds: number; plants: Set<(seconds: number) => void> };
const groves = new WeakMap<Phaser.Game, Grove>();

function groveFor(game: Phaser.Game): Grove {
  const existing = groves.get(game);
  if (existing) return existing;

  const grove: Grove = { seconds: 0, plants: new Set() };
  groves.set(game, grove);
  const playScenes = new Set<string>(
    SCENE_MANIFEST.filter((entry) =>
      ['exploration', 'interior', 'story', 'race', 'activity'].includes(entry.category),
    ).map((entry) => entry.key),
  );
  const playing = (scene: Phaser.Scene) =>
    scene.sys.isActive() && playScenes.has(scene.sys.settings.key);
  const settings = getBrowserAccessibilitySettingsStore();
  let still = settings.load().reducedMotion;
  const unsubscribe = settings.subscribe((value) => {
    still = value.reducedMotion;
  });
  const tick = (_time: number, delta: number) => {
    if (still || !game.scene.scenes.some(playing)) return;
    grove.seconds = (grove.seconds + delta / 1000) % 90;
    for (const paint of grove.plants) paint(grove.seconds);
  };
  game.events.on(Phaser.Core.Events.POST_STEP, tick);
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    game.events.off(Phaser.Core.Events.POST_STEP, tick);
    unsubscribe();
    groves.delete(game);
  });
  return grove;
}

// Children are local to their parent. Only the clock uses the world position.
export function moonflowerArt(
  scene: Phaser.Scene,
  x: number,
  id: number,
  variety: Variety,
  size: number,
) {
  const grove = groveFor(scene.game);
  const delay = bloomDelay(x, id);
  const prefix = `moonflower-${variety}-`;
  const layer = () =>
    scene.add
      .image(0, 0, `${prefix}A`)
      .setOrigin(0.5, 0.98)
      .setDisplaySize(size, size)
      .setFlipX(id % 3 === 1);
  const base = layer();
  const next = layer();
  let previous = '';
  const paint = (seconds: number) => {
    const { from, to, blend } = bloomAt(seconds, delay);
    if (previous !== from) {
      base.setTexture(prefix + from);
      next.setTexture(prefix + to);
      previous = from;
    }
    base.setAlpha(1 - blend);
    next.setAlpha(blend);
  };
  paint(grove.seconds);
  grove.plants.add(paint);
  base.once(Phaser.GameObjects.Events.DESTROY, () => grove.plants.delete(paint));
  return [base, next];
}
