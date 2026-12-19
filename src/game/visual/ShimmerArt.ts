import type Phaser from 'phaser';

const coin = '/art/shimmers/coin.png';
const pouch = '/art/shimmers/pouch.png';

export function preloadShimmers(scene: Phaser.Scene) {
  scene.load.image(coin, coin);
  scene.load.image(pouch, pouch);
}

export function shimmerIcon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  kind: 'coin' | 'pouch' = 'coin',
) {
  const key = kind === 'coin' ? coin : pouch;
  if (!scene.textures.exists(key)) {
    return scene.add
      .text(x, y, '✦', { fontSize: `${Math.round(size * 0.72)}px`, color: '#ffe196' })
      .setOrigin(0.5);
  }
  return scene.add.image(x, y, key).setDisplaySize(size, size);
}

export function shimmerCoinElement() {
  const icon = document.createElement('img');
  icon.src = coin;
  icon.alt = '';
  icon.draggable = false;
  icon.style.cssText =
    'width:1.6em;height:1.6em;vertical-align:middle;flex:none;margin-right:.22em;pointer-events:none';
  icon.onerror = () => icon.remove();
  return icon;
}
